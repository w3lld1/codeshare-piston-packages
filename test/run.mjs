// Installs the packages of dist/ into a real Piston with production's limits and runs programs on them.
// Usage: PISTON_URL=http://localhost:2000 node test/run.mjs
import assert from 'node:assert/strict';

const PISTON = process.env.PISTON_URL ?? 'http://localhost:2000';
const post = async (path, body) => {
  const res = await fetch(PISTON + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!res.ok) throw new Error(`${path} ${JSON.stringify(body).slice(0, 200)}: ${JSON.stringify(json)}`);
  return json;
};
const run = async (language, version, content, stdin = '') =>
  (await post('/api/v2/execute', { language, version, files: [{ content }], stdin, run_timeout: 3000 })).run;

const GO = '1.27.5', JAVA = '25.0.5', OLD_GO = '1.16.2', OLD_JAVA = '15.0.2';
for (const [language, version] of [['go', OLD_GO], ['java', OLD_JAVA], ['go', GO], ['java', JAVA]]) {
  await post('/api/v2/packages', { language, version });
  console.log(`installed ${language} ${version}`);
}

const goFmt = `package main
import ("bufio"; "fmt"; "os"; "sort"; "strings")
func main() {
  s := bufio.NewScanner(os.Stdin); s.Scan()
  a := []int{3, 1}; sort.Ints(a)
  fmt.Println(a, strings.ToUpper(s.Text()))
}`;
const javaMain = `import java.util.*; import java.util.stream.*;
public class Main { public static void main(String[] a) {
  List<Integer> l = new ArrayList<>(List.of(3, 1)); Collections.sort(l);
  System.out.println(l.stream().map(String::valueOf).collect(Collectors.joining(",")) + " " + new Scanner(System.in).nextLine());
} }`;

// Output and nothing else: stderr must stay empty, since a candidate sees it.
const cases = [
  ['go', GO, goFmt, 'привет', '[1 3] ПРИВЕТ\n'],
  ['go', GO, `package main
import ("encoding/json"; "fmt"; "net/http")
func main() { b, _ := json.Marshal(map[string]int{"a": 1}); fmt.Println(string(b), http.StatusText(200)) }`, '', '{"a":1} OK\n'],
  ['go', GO, `package main
import ("fmt"; "maps"; "slices")
func main() { for i := range 2 { fmt.Print(i) }; fmt.Println(slices.Sorted(maps.Keys(map[int]bool{2: true, 1: true})), min(3, 2)) }`, '', '01[1 2] 2\n'],
  ['java', JAVA, javaMain, 'привет', '1,3 привет\n'],
  ['java', JAVA, `sealed interface S permits A, B {} record A(int x) implements S {} record B() implements S {}
class Main { public static void main(String[] a) { S s = new A(7); System.out.println(switch (s) { case A(int x) -> "A" + x; case B b -> "B"; }); } }`, '', null],
];
for (const [language, version, code, stdin, stdout] of cases) {
  const r = await run(language, version, code, stdin);
  console.log(language, version, JSON.stringify({ out: r.stdout, err: r.stderr, code: r.code, signal: r.signal }));
  if (stdout === null) continue;
  assert.deepEqual([r.stdout, r.stderr, r.code], [stdout, '', 0]);
}

const goPanic = await run('go', GO, 'package main\nfunc main() { var a []int; _ = a[3] }');
assert.equal(goPanic.code, 1);
assert.match(goPanic.stderr, /index out of range \[3\] with length 0/);
const goBroken = await run('go', GO, 'package main\nfunc main() { x := 1 }');
assert.match(goBroken.stderr, /\.go:2:15: declared and not used: x/);
const javaThrow = await run('java', JAVA, 'class Main { public static void main(String[] a) { throw new IllegalStateException("да"); } }');
assert.equal(javaThrow.code, 1);
assert.match(javaThrow.stderr, /^Exception in thread "main" java\.lang\.IllegalStateException: да/);

// Start-up time, one program at a time and eight at once (jobs of several candidates).
const p95 = (list) => list.sort((a, b) => a - b)[Math.ceil(list.length * 0.95) - 1];
const measure = async (language, version, code, parallel) => {
  const wall = [], cpu = [];
  let memory = 0;
  for (let i = 0; i < 40 / parallel; i++) {
    for (const r of await Promise.all(Array.from({ length: parallel }, () => run(language, version, code, 'x')))) {
      assert.deepEqual([r.code, r.stderr], [0, ''], `${language} ${version} x${parallel}: ${JSON.stringify(r)}`);
      wall.push(r.wall_time); cpu.push(r.cpu_time); memory = Math.max(memory, r.memory);
    }
  }
  const row = { language, version, parallel, 'wall p95, ms': p95(wall), 'cpu p95, ms': p95(cpu), 'memory max, MiB': Math.round(memory / 2 ** 20) };
  return row;
};
const rows = [];
for (const parallel of [1, 8]) {
  for (const [language, code, versions] of [['go', goFmt, [OLD_GO, GO]], ['java', javaMain, [OLD_JAVA, JAVA]]]) {
    for (const version of versions) rows.push(await measure(language, version, code, parallel));
  }
}
console.table(rows);
const wall = (language, version) => rows.find((r) => r.language === language && r.version === version)['wall p95, ms'];
assert.ok(wall('java', JAVA) <= wall('java', OLD_JAVA) * 1.2, 'Java 25 starts more than 20 % slower than Java 15');
assert.ok(wall('go', GO) < 1500, 'Go needs half of the 3 s limit to start: the shipped build cache is not used');
