import { createContext } from 'svelte';

interface CanvasContext {
	addItem(fn: (ctx: CanvasRenderingContext2D) => void): void;
}

export const [getCanvas, setCanvas] = createContext<CanvasContext>();
