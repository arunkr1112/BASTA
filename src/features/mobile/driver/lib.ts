import { useMemo } from 'react';

import { useRoutes, useStops, useTrips, useVehicleChecks, useVehicles } from '@/features/transport/hooks';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { useSession } from '@/store/session';

/** Operational "today" for the demo so seeded trips and checks line up. */
export const TODAY = DEMO_TODAY_ISO;

/**
 * Everything the driver app needs: the signed-in driver's assigned route,
 * vehicle, stops (in order), and today's vehicle-check / trip status.
 */
export function useDriverContext() {
  const user = useSession((s) => s.user);
  const staffId = user?.staffId;

  const routes = useRoutes();
  const vehicles = useVehicles();
  const route = useMemo(() => routes.data?.find((r) => r.driverId === staffId), [routes.data, staffId]);
  const stops = useStops(route?.id);
  const checks = useVehicleChecks(TODAY);
  const trips = useTrips(TODAY);

  const vehicle = useMemo(() => vehicles.data?.find((v) => v.id === route?.vehicleId), [vehicles.data, route]);
  const todaysCheck = useMemo(() => checks.data?.find((c) => c.routeId === route?.id), [checks.data, route]);
  const todaysTrips = useMemo(
    () => (trips.data ?? []).filter((t) => t.routeId === route?.id).sort((a, b) => a.direction.localeCompare(b.direction)),
    [trips.data, route],
  );
  const activeTrip = todaysTrips.find((t) => t.status === 'Running');

  return {
    user,
    staffId,
    route,
    vehicle,
    stops: [...(stops.data ?? [])].sort((a, b) => a.order - b.order),
    todaysCheck,
    checkedToday: !!todaysCheck,
    todaysTrips,
    activeTrip,
    isLoading: routes.isLoading || vehicles.isLoading || stops.isLoading || checks.isLoading || trips.isLoading,
    isError: routes.isError || vehicles.isError || stops.isError || checks.isError || trips.isError,
    refetch: () => {
      void routes.refetch();
      void vehicles.refetch();
      void stops.refetch();
      void checks.refetch();
      void trips.refetch();
    },
  };
}
