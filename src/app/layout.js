import "./globals.css";
import MuiAppThemeProvider from "./ui/MuiAppThemeProvider";

export const metadata = {
  title: "CAP · Auditorías LPA",
  description: "Sistema de gestión de auditorías LPA - Tristone",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <MuiAppThemeProvider>{children}</MuiAppThemeProvider>
      </body>
    </html>
  );
}
