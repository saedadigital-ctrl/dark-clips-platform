import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import LinkProcessor from "./pages/LinkProcessor";
import Clips from "./pages/Clips";
import ClipAnalysis from "./pages/ClipAnalysis";
import RumbleExample from "./pages/RumbleExample";
import Webhooks from "@/pages/Webhooks";
import WebhookLogs from "@/pages/WebhookLogs";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/clips" component={Clips} />
      <Route path="/analysis" component={ClipAnalysis} />
      <Route path="/webhooks" component={Webhooks} />
      <Route path="/webhook-logs" component={WebhookLogs} />
      <Route path="/rumble-example" component={RumbleExample} />
      <Route path="/404" component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
