import { createRoadRenderer } from '../../shared/driving/road-render.ts';
import { roadArrow } from '../../shared/driving/road-render-signs.ts';
import { roadLines } from '../../shared/driving/road-lines.ts';
import { roadStrips } from '../../shared/driving/road-strips.ts';
import { roadPosts } from '../../shared/driving/road-posts.ts';
import { roadControls } from '../../shared/driving/road-controls.ts';
import { roadObstacles } from '../../shared/driving/road-obstacles.ts';

export const roadArt = createRoadRenderer(roadArrow, roadLines(), roadStrips());
export const postPlan = roadPosts();
export const roadCtl = roadControls();
export const roadClear = roadObstacles();
