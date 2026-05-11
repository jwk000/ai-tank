import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettierConfig from "eslint-config-prettier";

export default tseslint.config(
    {
        ignores: [
            "**/node_modules/**",
            "**/dist/**",
            "**/build/**",
            "**/coverage/**",
            "**/*.tsbuildinfo",
            "**/playwright-report/**",
            "**/test-results/**",
            ".sisyphus/**",
            "docs/**",
            // ADR-011-amend-3 (§13.C.8) vendor lint 例外：Suroi 派生 verbatim，禁修改
            "common/src/utils/baseBullet.ts",
            "common/src/utils/byteStream.ts",
            "common/src/utils/hitbox.ts",
            "common/src/utils/math.ts",
            "common/src/utils/misc.ts",
            "common/src/utils/random.ts",
            "common/src/utils/vector.ts",
            "common/src/packets/packetStream.ts",
            "server/src/utils/grid.ts",
            "server/src/game.ts"
        ]
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        languageOptions: {
            parserOptions: {
                ecmaVersion: 2022,
                sourceType: "module"
            }
        },
        rules: {
            "@typescript-eslint/no-explicit-any": "error",
            "@typescript-eslint/ban-ts-comment": [
                "error",
                {
                    "ts-expect-error": true,
                    "ts-ignore": true,
                    "ts-nocheck": true,
                    "ts-check": false
                }
            ],
            "@typescript-eslint/consistent-type-assertions": [
                "error",
                {
                    assertionStyle: "as",
                    objectLiteralTypeAssertions: "allow-as-parameter"
                }
            ],
            "@typescript-eslint/no-unused-vars": [
                "error",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_"
                }
            ],
            "no-default-export": "off",
            "import/no-default-export": "off"
        }
    },
    {
        files: ["**/vite.config.ts", "**/playwright.config.ts", "**/eslint.config.js"],
        rules: {
            "import/no-default-export": "off"
        }
    },
    prettierConfig
);
