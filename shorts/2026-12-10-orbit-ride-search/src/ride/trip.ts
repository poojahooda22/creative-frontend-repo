// The demo's trip. The route lengths come from the map file (the trip is 3.2 km, the driver's way
// in 2.4 km); the rest is sample content for a working screen.
export const TRIP = {
  pickup: '100 Feet Road',
  pickupArea: 'Indiranagar',
  drop: 'Ulsoor Lake',
  ride: 'Orbit Go AC',
  seats: 4,
  fare: 138.2,
  arrival: '9:56 AM',
  pickupEta: '4 min',
  extras: [20, 30, 50],
  driver: 'Ravi Kumar',
  firstName: 'Ravi',
  initials: 'RK',
  rating: '4.9',
  car: 'White Dzire',
  plate: 'KA 03 MN 4821',
  pin: '7305',
  driverAway: '2.4 km',
} as const

export const rupees = (amount: number): string => `₹${amount.toFixed(2)}`
