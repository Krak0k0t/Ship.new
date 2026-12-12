import { useEffect, useState } from 'react';
import { computeModalPageLayout, type ModalViewportLayout } from './modalPagination';

export function useModalViewportFit(): ModalViewportLayout {
  const [layout, setLayout] = useState<ModalViewportLayout>(() =>
    typeof window !== 'undefined'
      ? computeModalPageLayout(window.innerWidth, window.innerHeight)
      : computeModalPageLayout(1280, 720),
  );

  useEffect(() => {
    const onResize = () => {
      setLayout(computeModalPageLayout(window.innerWidth, window.innerHeight));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return layout;
}
