import {router} from 'expo-router';
import type {Plan} from './planner';
export function showPlan(p:Plan){router.push({pathname:'/(tabs)/map',params:{routeIds:p.stops.map(x=>x.place.id).join(','),routeData:JSON.stringify(p.stops.map(x=>x.place)),placeId:''}});}
