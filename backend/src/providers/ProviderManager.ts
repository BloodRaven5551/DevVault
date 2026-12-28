import { CodeforcesProvider } from "./codeforces/CodeforcesProvider";
import { AtCoderProvider } from "./atcoder/AtCoderProvider";
import type { Provider } from "./shared/Provider";

export class ProviderManager {
  private providers: Provider[];

  constructor() {
    this.providers = [
      new CodeforcesProvider(),
      new AtCoderProvider(),
    ];
  }

  getProviders(): Provider[] {
    return this.providers;
  }

  getProvider(name: string): Provider | undefined {
    return this.providers.find(
      (provider) =>
        provider.name.toLowerCase() === name.toLowerCase()
    );
  }
}
