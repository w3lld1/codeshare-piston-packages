import java.util.*;
import java.util.function.*;
import java.util.stream.*;

// Loads what interview programs usually use, so that these classes land in the shared archive (prepare.sh).
public class Warmup {
    record Point(int x, int y) {}
    interface Shape { double area(); }
    enum Color { RED, GREEN }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        String line = in.hasNextLine() ? in.nextLine() : "";
        List<Integer> list = new ArrayList<>(List.of(3, 1, 2));
        Collections.sort(list);
        Map<String, Integer> map = new HashMap<>();
        for (String w : (line + " a b a").split(" ")) map.merge(w, 1, Integer::sum);
        Map<Integer, List<String>> tree = new TreeMap<>(map.keySet().stream().collect(Collectors.groupingBy(String::length)));
        Deque<Integer> deque = new ArrayDeque<>(list);
        PriorityQueue<int[]> queue = new PriorityQueue<>(Comparator.comparingInt(a -> a[0]));
        queue.add(new int[] {deque.pop(), 1});
        Set<Point> points = new LinkedHashSet<>(Set.of(new Point(1, 2)));
        Shape shape = () -> 2.5;
        Function<Integer, Integer> square = n -> n * n;
        StringBuilder sb = new StringBuilder();
        for (Color c : Color.values()) sb.append(c).append(switch (c) { case RED -> 1; case GREEN -> 2; });
        System.out.println(list.stream().map(square).map(String::valueOf).collect(Collectors.joining(",")) + sb + tree + points);
        System.out.printf("%.2f %s %d%n", shape.area(), Optional.of(line), IntStream.range(0, 5).sum());
        System.out.println(Arrays.toString(new int[] {1, 2}) + Arrays.asList(1, 2) + new StringBuilder("ab").reverse());
        try {
            Object o = list.get(10);
        } catch (IndexOutOfBoundsException e) {
            System.err.println(e.getMessage());
        }
    }
}
