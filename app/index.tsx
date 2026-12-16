import { Redirect } from 'expo-router';
import {useSession} from '@/lib/session';
export default function Index(){const {session,ready}=useSession();if(!ready)return null;return <Redirect href={session?'/(tabs)/home':'/auth/welcome'}/>;}
