import java.nio.file.Path;

/** Run with: java -ea -cp target/classes:target/test-classes RookTest */
public final class RookTest {
    public static void main(String[] args) {
        assert Rook.data("Mac OS X", "/Users/a", null).equals(Path.of("/Users/a/Library/Application Support/Rook"));
        assert Rook.data("Windows 11", "C:/Users/a", "C:/Users/a/AppData/Local").equals(Path.of("C:/Users/a/AppData/Local/Rook"));
        assert Rook.data("Linux", "/home/a", null).equals(Path.of("/home/a/.local/share/rook"));
        assert Rook.ours("file:///app/index.html") && !Rook.ours("https://github.com/") && !Rook.ours("http://file:80/");
        System.out.println("ok");
    }
}
