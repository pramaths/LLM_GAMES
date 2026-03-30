import "./chessboardInit";
import "@chrisoakman/chessboardjs/dist/chessboard-1.0.0.min.js";
import "@chrisoakman/chessboardjs/dist/chessboard-1.0.0.min.css";
import "@solana/wallet-adapter-react-ui/styles.css";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
