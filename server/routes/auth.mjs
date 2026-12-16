import {Router} from 'express';
import {register,login,me,logout} from '../controllers/auth.mjs';
import {wrap,limit,requireAuth} from '../middleware/http.mjs';
export const authRoutes=Router();
const authLimit=limit(15);
authRoutes.post('/register',authLimit,wrap(register));authRoutes.post('/login',authLimit,wrap(login));
authRoutes.get('/me',requireAuth,wrap(me));authRoutes.post('/logout',requireAuth,wrap(logout));
