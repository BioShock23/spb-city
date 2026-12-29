import { createRoadRenderer } from '../../shared/driving/road-render.js';
import { roadArrow } from '../../shared/driving/road-render-signs.js';
import { roadLines } from '../../shared/driving/road-lines.js';
import { roadStrips } from '../../shared/driving/road-strips.js';
import { roadPosts } from '../../shared/driving/road-posts.js';
import { roadControls } from '../../shared/driving/road-controls.js';
import { roadObstacles } from '../../shared/driving/road-obstacles.js';

export const roadArt = createRoadRenderer(roadArrow, roadLines(), roadStrips());
export const postPlan = roadPosts();
export const roadCtl = roadControls();
export const roadClear = roadObstacles();
