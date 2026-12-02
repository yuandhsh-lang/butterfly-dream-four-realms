import './styles/main.css';
import { DreamApp } from './core/DreamApp';

const canvas = document.getElementById('dream-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-root') as HTMLElement;

const app = new DreamApp(canvas, uiRoot);
app.boot().catch((err) => {
  console.error('[ButterflyDream] Boot failed:', err);
  const sub = document.getElementById('loading-sub');
  if (sub) {
    sub.textContent = `加载遇到异常：${err instanceof Error ? err.message : String(err)}（请按 F5 刷新重试）`;
  }
});
