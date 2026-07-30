export const REQUIRED_ASSET_SAFE_MESSAGE =
  "A required game asset could not be loaded. Please reload and try again.";

export class RequiredAssetError extends Error {
  readonly code = "REQUIRED_ASSET_FAILED" as const;

  constructor(
    readonly assetId: string,
    options?: ErrorOptions,
  ) {
    super(REQUIRED_ASSET_SAFE_MESSAGE, options);
    this.name = "RequiredAssetError";
  }
}

export interface AssetLogger {
  warn(message: string): void;
}

export class AssetManager {
  private readonly loggedOptionalFailures = new Set<string>();

  constructor(
    private readonly logger: AssetLogger = console,
  ) {}

  async loadRequired<T>(
    assetId: string,
    loader: () => Promise<T>,
  ): Promise<T> {
    try {
      return await loader();
    } catch (cause) {
      throw new RequiredAssetError(assetId, { cause });
    }
  }

  async loadOptional<T>(
    assetId: string,
    loader: () => Promise<T>,
    documentedFallback: T,
  ): Promise<T> {
    try {
      return await loader();
    } catch {
      if (!this.loggedOptionalFailures.has(assetId)) {
        this.loggedOptionalFailures.add(assetId);
        this.logger.warn(
          `Optional asset "${assetId}" was unavailable; using its documented fallback.`,
        );
      }
      return documentedFallback;
    }
  }
}
