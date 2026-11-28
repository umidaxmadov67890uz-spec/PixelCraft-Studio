import { PencilBrush } from 'fabric';
import { meta } from './objectMeta';

type PathData = Parameters<PencilBrush['createPath']>[0];

/**
 * PencilBrush that keeps the sampled points on the resulting Path (so the vector
 * eraser can later split the stroke) and applies opacity at object level.
 */
export class StrokeBrush extends PencilBrush {
  baseColor = '#202124';
  strokeOpacity = 1;

  override createPath(pathData: PathData) {
    const path = super.createPath(pathData);
    const pts = (this._points ?? []).map((p) => [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100]);
    path.set({
      stroke: this.baseColor,
      opacity: this.strokeOpacity,
      fill: null,
      strokeUniform: true,
    });
    const m = meta(path);
    m.pcKind = 'stroke';
    m.pcPoints = pts;
    m.pcName = 'Drawing';
    return path;
  }
}
