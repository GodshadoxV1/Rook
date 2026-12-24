import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Desktop;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.GraphicsEnvironment;
import java.awt.Rectangle;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;
import java.io.IOException;
import java.net.URI;
import java.nio.channels.FileChannel;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import javax.swing.BorderFactory;
import javax.swing.ImageIcon;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.SwingConstants;
import javax.swing.SwingUtilities;
import me.friwi.jcefmaven.CefAppBuilder;
import me.friwi.jcefmaven.EnumProgress;
import me.friwi.jcefmaven.MavenCefAppHandlerAdapter;
import org.cef.CefApp;
import org.cef.CefClient;
import org.cef.CefSettings;
import org.cef.browser.CefBrowser;
import org.cef.browser.CefFrame;
import org.cef.callback.CefContextMenuParams;
import org.cef.callback.CefMenuModel;
import org.cef.handler.CefContextMenuHandlerAdapter;
import org.cef.handler.CefLifeSpanHandlerAdapter;
import org.cef.handler.CefRequestHandlerAdapter;
import org.cef.network.CefRequest;

/** The game is the web page of this repository, shown by a Chromium that comes along: the same picture everywhere, old Macs included. Only the whole Stockfish is downloaded, by the page, at the first opening. */
public final class Rook {
    private Rook() {}

    /** Where the system wants a program to keep its files. */
    static Path data(String system, String user, String local) {
        String name = "io.github.godshadoxv1.rook.java";
        if (system.startsWith("Mac")) return Path.of(user, "Library", "Application Support", name);
        if (system.startsWith("Windows") && local != null) return Path.of(local, name);
        return Path.of(user, ".local", "share", name);
    }

    /** The pages packed with the program. Any other address belongs in a browser. */
    static boolean ours(String url) {
        return url.startsWith("file:") || url.startsWith("devtools:") || url.startsWith("about:");
    }

    /** Opens what is not ours in the browser of the system, and says whether it did. */
    private static boolean browse(String url) {
        if (ours(url)) return false;
        try {
            if (url.startsWith("https:")) Desktop.getDesktop().browse(URI.create(url));
        } catch (IOException | RuntimeException e) {
            System.err.println("No browser for " + url + ": " + e);
        }
        return true;
    }

    public static void main(String[] args) throws Exception {
        Path pages = Path.of(System.getProperty("rook.pages", ".")).toAbsolutePath().normalize();
        Path data = data(System.getProperty("os.name"), System.getProperty("user.home"), System.getenv("LOCALAPPDATA"));
        Files.createDirectories(data);

        // two Chromiums cannot share one folder. The lock goes away with the program, however it ends
        FileChannel lock = FileChannel.open(data.resolve("lock"), StandardOpenOption.CREATE, StandardOpenOption.WRITE);
        if (lock.tryLock() == null) {
            JOptionPane.showMessageDialog(null, "Rook est déjà ouvert.", "Rook", JOptionPane.INFORMATION_MESSAGE);
            return;
        }

        JLabel note = new JLabel("Rook", SwingConstants.CENTER);
        JFrame window = new JFrame("Rook");
        SwingUtilities.invokeAndWait(() -> {
            note.setOpaque(true);
            note.setBackground(new Color(0x0c, 0x0d, 0x10));
            note.setForeground(new Color(0xe9, 0xe7, 0xe2));
            note.setFont(note.getFont().deriveFont(Font.PLAIN, 17f));
            note.setBorder(BorderFactory.createEmptyBorder(24, 24, 24, 24));
            window.setIconImage(new ImageIcon(pages.resolve("icon-180.png").toString()).getImage());
            window.setDefaultCloseOperation(JFrame.DO_NOTHING_ON_CLOSE);
            window.getContentPane().add(note, BorderLayout.CENTER);
            window.setMinimumSize(new Dimension(380, 560));
            Rectangle room = GraphicsEnvironment.getLocalGraphicsEnvironment().getMaximumWindowBounds(); // the screen, less its bars
            Dimension size = new Dimension(Math.min(1280, room.width), Math.min(860, room.height));
            window.setBounds(room.x + (room.width - size.width) / 2, room.y + (room.height - size.height) / 2, size.width, size.height);
            window.setVisible(true);
        });

        try {
            open(window, note, pages, data);
        } catch (Exception | LinkageError e) {
            e.printStackTrace();
            JOptionPane.showMessageDialog(window, "Rook n’a pas pu démarrer.\n" + e.getMessage(), "Rook", JOptionPane.ERROR_MESSAGE);
            System.exit(1);
        }
    }

    private static void open(JFrame window, JLabel note, Path pages, Path data) throws Exception {
        CefAppBuilder builder = new CefAppBuilder();
        // on Windows, beside the program, which takes it away when it is removed. On a Mac, nothing may be added to a program
        Path home = System.getProperty("os.name").startsWith("Windows") ? pages : data;
        builder.setInstallDir(home.resolve("chromium").toFile());
        builder.setProgressHandler((step, percent) -> {
            if (step == EnumProgress.EXTRACTING) SwingUtilities.invokeLater(() -> note.setText("Première ouverture : préparation de Rook…"));
        });
        // no welcome dialog of the browser. And macOS would ask for the password of the session, for cookies the game has not
        // and this Chromium would call Google at each start, then download parts of a browser: the game only gets its site, for the whole Stockfish, and what an online game needs: the broker and what lets two devices reach each other
        builder.addJcefArgs("--no-first-run", "--use-mock-keychain", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE godshadoxv1.github.io, EXCLUDE 0.peerjs.com, EXCLUDE stun.l.google.com, EXCLUDE eu-0.turn.peerjs.com, EXCLUDE us-0.turn.peerjs.com");
        CefSettings settings = builder.getCefSettings();
        settings.windowless_rendering_enabled = false;
        settings.cache_path = data.resolve("jeu").toString(); // the game in progress, the ranking and the settings
        settings.log_severity = CefSettings.LogSeverity.LOGSEVERITY_ERROR;
        settings.log_file = data.resolve("chromium.log").toString();
        builder.setAppHandler(new MavenCefAppHandlerAdapter() {
            @Override
            public void stateHasChanged(CefApp.CefAppState state) {
                if (state == CefApp.CefAppState.TERMINATED) System.exit(0);
            }
        });

        CefApp app = builder.build();
        CefClient client = app.createClient();
        client.addLifeSpanHandler(new CefLifeSpanHandlerAdapter() {
            @Override
            public boolean onBeforePopup(CefBrowser browser, CefFrame frame, String url, String name) {
                return browse(url);
            }
        });
        client.addRequestHandler(new CefRequestHandlerAdapter() {
            @Override
            public boolean onBeforeBrowse(CefBrowser browser, CefFrame frame, CefRequest request, boolean gesture, boolean redirect) {
                return browse(request.getURL());
            }
        });
        client.addContextMenuHandler(new CefContextMenuHandlerAdapter() {
            @Override
            public void onBeforeContextMenu(CefBrowser browser, CefFrame frame, CefContextMenuParams params, CefMenuModel model) {
                model.clear();
            }
        });
        CefBrowser browser = client.createBrowser(pages.resolve("index.html").toUri().toString(), false, false);

        SwingUtilities.invokeLater(() -> {
            window.getContentPane().removeAll();
            window.getContentPane().add(browser.getUIComponent(), BorderLayout.CENTER);
            window.revalidate();
            window.addWindowListener(new WindowAdapter() {
                @Override
                public void windowClosing(WindowEvent e) {
                    app.dispose(); // then TERMINATED, above
                    window.dispose();
                }
            });
        });
    }
}
