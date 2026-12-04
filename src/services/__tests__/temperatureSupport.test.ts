import { describe, it, expect } from "@jest/globals";
import {
  getAIConfig,
  modelSupportsTemperature,
} from "../../../app/api/ai/config";

describe("modelSupportsTemperature", () => {
  it("omits temperature for current reasoning models", () => {
    expect(modelSupportsTemperature("gpt-6-luna")).toBe(false);
    expect(modelSupportsTemperature("gpt-6.1-terra")).toBe(false);
    expect(modelSupportsTemperature("gpt-6.2-sol")).toBe(false);
  });

  it("uses a Claude model when Anthropic is selected without a model override", () => {
    const originalProvider = process.env.AI_PROVIDER;
    const originalModel = process.env.AI_MODEL;
    try {
      process.env.AI_PROVIDER = "anthropic";
      delete process.env.AI_MODEL;
      expect(getAIConfig().model).toBe("claude-sonnet-5-5");
      process.env.AI_MODEL = "custom-provider-model";
      expect(getAIConfig().model).toBe("custom-provider-model");
    } finally {
      if (originalProvider === undefined) delete process.env.AI_PROVIDER;
      else process.env.AI_PROVIDER = originalProvider;
      if (originalModel === undefined) delete process.env.AI_MODEL;
      else process.env.AI_MODEL = originalModel;
    }
  });

  it("should return false for GPT-5-mini models", () => {
    expect(modelSupportsTemperature("gpt-5-mini")).toBe(false);
    expect(modelSupportsTemperature("GPT-5-MINI")).toBe(false);
    expect(modelSupportsTemperature("gpt-5-mini-128k")).toBe(false);
  });

  it("should return false for o1 models", () => {
    expect(modelSupportsTemperature("o1-mini")).toBe(false);
    expect(modelSupportsTemperature("o1-preview")).toBe(false);
    expect(modelSupportsTemperature("O1-MINI")).toBe(false);
  });

  it("should return false for o3 models", () => {
    expect(modelSupportsTemperature("o3-mini")).toBe(false);
    expect(modelSupportsTemperature("O3-MINI")).toBe(false);
  });

  it("should return true for standard GPT models", () => {
    expect(modelSupportsTemperature("gpt-4")).toBe(true);
    expect(modelSupportsTemperature("gpt-4-turbo")).toBe(true);
    expect(modelSupportsTemperature("gpt-3.5-turbo")).toBe(true);
    expect(modelSupportsTemperature("gpt-4o")).toBe(true);
  });

  it("should return true for Claude models", () => {
    expect(modelSupportsTemperature("claude-3-sonnet-20240229")).toBe(true);
    expect(modelSupportsTemperature("claude-3-opus-20240229")).toBe(true);
  });

  it("should handle empty or undefined model names", () => {
    expect(modelSupportsTemperature("")).toBe(true);
    expect(modelSupportsTemperature(undefined as any)).toBe(true);
  });
});
