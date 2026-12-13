import { Footer, Header } from "./components/Chrome";
import { useRoute } from "./lib/router";
import History from "./pages/History";
import Landing from "./pages/Landing";
import Report from "./pages/Report";
import Running from "./pages/Running";

export default function App() {
  const route = useRoute();
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-signal-500 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <Header />
      <div id="main" tabIndex={-1} className="flex-1 outline-none">
        {route.name === "home" && <Landing />}
        {route.name === "run" && <Running />}
        {route.name === "report" && <Report key={route.id} id={route.id} />}
        {route.name === "history" && <History />}
      </div>
      <Footer />
    </div>
  );
}
