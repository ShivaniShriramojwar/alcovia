import { AppRouter } from "@/app/router";
import { DemoStoreProvider } from "@/store/demo-store";

function App() {
  return (
    <DemoStoreProvider>
      <AppRouter />
    </DemoStoreProvider>
  );
}

export default App;
