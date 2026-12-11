import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { ink: "#0B0D10", card: "#13161C", hover: "#1B1F27", line: "#232832", lime: "#C6F135", amber: "#F59E0B", crimson: "#EF4444" },
    fontFamily: { sans: ["var(--font-inter)", "sans-serif"], display: ["var(--font-grotesk)", "sans-serif"] },
  } },
  plugins: [],
};
export default config;
