import { AigcCardContainer, type AigcCardSlideRenderers } from "./AigcCardContainer";
import type { AigcResourceHandle } from "../resourceRegistry";

export type AigcResourceGalleryProps = {
  handles: AigcResourceHandle[];
  renderers?: AigcCardSlideRenderers;
};

export function AigcResourceGallery({ handles, renderers }: AigcResourceGalleryProps) {
  return (
    <section className="component-grid">
      {handles.map((handle) => (
        <AigcCardContainer handle={handle} key={handle.id} renderers={renderers} />
      ))}
    </section>
  );
}
