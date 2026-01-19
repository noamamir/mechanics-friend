import { Link, Navigate } from 'react-router-dom'
import { useUserStore } from '../store/useUserStore'

type VehicleArea = {
  id: string
  name: string
  description: string
}

const AREAS: VehicleArea[] = [
  { id: 'engine', name: 'Engine', description: 'Oil, cooling, belts, plugs, sensors, leaks' },
  { id: 'transmission', name: 'Transmission', description: 'Fluid, shifting issues, mounts, driveline' },
  { id: 'brakes', name: 'Brakes', description: 'Pads/rotors, calipers, fluid, ABS' },
  { id: 'steering-suspension', name: 'Steering & Suspension', description: 'Alignment, struts, bushings, joints' },
  { id: 'body-interior', name: 'Body & Interior', description: 'Lights, trim, cabin filters, electrical basics' },
]

export default function VehicleHelperPage() {
  const { isLoggedIn, car } = useUserStore()

  if (!isLoggedIn) return <Navigate to="/login" replace />

  const carTitle = car
    ? `${car.year} ${car.brand} ${car.model}${car.submodel ? ` (${car.submodel})` : ''}`
    : 'Your Vehicle'

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Vehicle Helper</h1>
            <p className="text-gray-600">{carTitle}</p>
          </div>
          <Link
            to="/login"
            className="text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            Change vehicle
          </Link>
        </div>

        {/* "Picture" area (placeholder card until you add real uploads/images) */}
        <div className="rounded-2xl bg-white shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-primary-600 to-indigo-600 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="text-white">
                <div className="text-lg font-semibold">Your Car</div>
                <div className="text-sm opacity-90">
                  {car?.vin ? `VIN: ${car.vin}` : 'No VIN saved'}
                </div>
              </div>
              <div className="text-white/90 text-sm">
                {/* Placeholder "image" badge */}
                <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1">
                  Image placeholder
                </span>
              </div>
            </div>
          </div>
          <div className="p-6">
            <div className="aspect-[16/6] w-full rounded-xl border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center">
              <div className="text-center">
                <div className="text-gray-800 font-medium">{carTitle}</div>
                <div className="text-sm text-gray-500 mt-1">
                  Next: we can add upload, camera capture, or auto image by make/model.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Areas table */}
        <div className="rounded-2xl bg-white shadow-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-900">Vehicle Areas</h2>
            <p className="text-sm text-gray-600">
              Pick an area to start troubleshooting or find guided procedures.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Area
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    What you’ll do
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {AREAS.map((area) => (
                  <tr key={area.id} className="hover:bg-gray-50">
                    <td className="px-0 py-0" colSpan={2}>
                      <Link
                        to={`/vehicle/area/${area.id}`}
                        className="flex items-start justify-between px-6 py-4"
                      >
                        <span className="font-medium text-gray-900">{area.name}</span>
                        <span className="text-sm text-gray-600">{area.description}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

