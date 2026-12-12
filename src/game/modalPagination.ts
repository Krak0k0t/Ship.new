export interface ModalPageSlice<T> {
  items: T[];
  page: number;
  totalPages: number;
}

export interface ModalViewportLayout {
  isCompactWidth: boolean;
  isTabletOrNarrow: boolean;
  isShortHeight: boolean;
  isTightViewport: boolean;
}

export function slicePage<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize: number,
): ModalPageSlice<T> {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const page = Math.min(totalPages - 1, Math.max(0, Math.floor(requestedPage)));
  const start = page * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page,
    totalPages,
  };
}

export function computeModalPageLayout(
  viewportWidth: number,
  viewportHeight: number,
): ModalViewportLayout {
  const isCompactWidth = viewportWidth < 640;
  const isTabletOrNarrow = viewportWidth < 1024;
  const isShortHeight = viewportHeight < 700;
  const isTightViewport = viewportWidth < 768 || viewportHeight < 680;
  return {
    isCompactWidth,
    isTabletOrNarrow,
    isShortHeight,
    isTightViewport,
  };
}
