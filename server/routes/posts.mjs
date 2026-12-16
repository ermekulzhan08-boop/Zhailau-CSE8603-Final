import {Router} from 'express';
import * as c from '../controllers/posts.mjs';
import {wrap,requireAuth,limit} from '../middleware/http.mjs';
export const postsRoutes=Router();postsRoutes.use(requireAuth,limit(120));
postsRoutes.get('/',wrap(c.list));postsRoutes.post('/',limit(8),wrap(c.create));postsRoutes.patch('/:id',wrap(c.update));postsRoutes.delete('/:id',wrap(c.remove));postsRoutes.get('/:id/photo',wrap(c.getPhoto));postsRoutes.post('/:id/like',wrap(c.like));postsRoutes.post('/:id/comment',wrap(c.comment));postsRoutes.post('/:id/report',wrap(c.report));
