declare module "page-flip" {
  export interface PageFlipSettings {
    width?: number;
    height?: number;
    size?: "fixed" | "stretch";
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    drawShadow?: boolean;
    flippingTime?: number;
    usePortrait?: boolean;
    startPage?: number;
    autoSize?: boolean;
    maxShadowOpacity?: number;
    showCover?: boolean;
    mobileScrollSupport?: boolean;
  }

  export class PageFlip {
    constructor(root: HTMLElement, settings: PageFlipSettings);
    loadFromHTML(items: NodeListOf<Element> | Element[]): void;
    updateFromHtml(items: NodeListOf<Element> | Element[]): void;
    destroy(): void;
    flip(page: number, corner?: string): void;
    flipNext(corner?: string): void;
    flipPrev(corner?: string): void;
    getPageCount(): number;
    getCurrentPageIndex(): number;
    getOrientation(): "portrait" | "landscape";
    on(event: "flip", callback: (e: { data: number }) => void): void;
    on(event: "changeState", callback: (e: { data: string }) => void): void;
    on(event: string, callback: (e: { data: unknown }) => void): void;
  }
}
