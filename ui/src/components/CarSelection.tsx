import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUserStore } from '../store/useUserStore'

interface CarData {
  brand: string
  model: string
  year: string
  submodel: string
  vin: string
}

const CarSelection = () => {
  const { car, setCar } = useUserStore()
  const navigate = useNavigate()
  const [selectionMethod, setSelectionMethod] = useState<'manual' | 'vin'>('manual')
  const [carData, setCarData] = useState<CarData>({
    brand: car?.brand ?? '',
    model: car?.model ?? '',
    year: car?.year ?? '',
    submodel: car?.submodel ?? '',
    vin: car?.vin ?? '',
  })

  // Sample car data - in a real app, this would come from an API
  const carBrands = [
    'Toyota', 'Honda', 'Ford', 'Chevrolet', 'BMW', 'Mercedes-Benz',
    'Audi', 'Volkswagen', 'Nissan', 'Hyundai', 'Kia', 'Mazda',
    'Subaru', 'Jeep', 'Ram', 'GMC', 'Dodge', 'Lexus', 'Acura', 'Infiniti'
  ]

  const carModels: Record<string, string[]> = {
    'Toyota': ['Camry', 'Corolla', 'RAV4', 'Highlander', 'Prius', 'Tacoma', 'Tundra', '4Runner'],
    'Honda': ['Civic', 'Accord', 'CR-V', 'Pilot', 'Odyssey', 'Ridgeline', 'HR-V', 'Passport'],
    'Ford': ['F-150', 'Mustang', 'Explorer', 'Escape', 'Edge', 'Fusion', 'Ranger', 'Bronco'],
    'Chevrolet': ['Silverado', 'Equinox', 'Tahoe', 'Malibu', 'Traverse', 'Camaro', 'Colorado', 'Suburban'],
    'BMW': ['3 Series', '5 Series', 'X3', 'X5', 'X1', '7 Series', 'X7', 'M3'],
    'Mercedes-Benz': ['C-Class', 'E-Class', 'GLC', 'GLE', 'S-Class', 'A-Class', 'G-Class', 'GLA'],
  }

  const years = Array.from({ length: 30 }, (_, i) => (2024 - i).toString())

  const handleInputChange = (field: keyof CarData, value: string) => {
    setCarData((prev: CarData) => ({ ...prev, [field]: value }))
    
    // Reset dependent fields when parent changes
    if (field === 'brand') {
      setCarData((prev: CarData) => ({ ...prev, model: '', year: '', submodel: '' }))
    }
    if (field === 'model') {
      setCarData((prev: CarData) => ({ ...prev, year: '', submodel: '' }))
    }
    if (field === 'year') {
      setCarData((prev: CarData) => ({ ...prev, submodel: '' }))
    }
  }

  const handleVINChange = (vin: string) => {
    // VIN validation (basic - VINs are 17 characters)
    const cleanedVIN = vin.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, '')
    if (cleanedVIN.length <= 17) {
      setCarData((prev: CarData) => ({ ...prev, vin: cleanedVIN }))
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (selectionMethod === 'vin') {
      if (carData.vin.length === 17) {
        // Save VIN-based car selection
        setCar({
          brand: carData.brand,
          model: carData.model,
          year: carData.year,
          submodel: carData.submodel || undefined,
          vin: carData.vin,
        })
        navigate('/vehicle')
      } else {
        alert('Please enter a valid 17-character VIN')
      }
    } else {
      if (carData.brand && carData.model && carData.year) {
        setCar({
          brand: carData.brand,
          model: carData.model,
          year: carData.year,
          submodel: carData.submodel || undefined,
          vin: carData.vin || undefined,
        })
        navigate('/vehicle')
      } else {
        alert('Please fill in all required fields (Brand, Model, Year)')
      }
    }
  }

  return (
    <div className="space-y-6">
      {/* Selection Method Toggle */}
      <div className="flex gap-4 mb-6">
        <button
          type="button"
          onClick={() => {
            setSelectionMethod('manual')
            setCarData({ brand: '', model: '', year: '', submodel: '', vin: '' })
          }}
          className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
            selectionMethod === 'manual'
              ? 'bg-primary-600 text-white shadow-md'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Manual Selection
        </button>
        <button
          type="button"
          onClick={() => {
            setSelectionMethod('vin')
            setCarData({ brand: '', model: '', year: '', submodel: '', vin: '' })
          }}
          className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
            selectionMethod === 'vin'
              ? 'bg-primary-600 text-white shadow-md'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          VIN Lookup
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {selectionMethod === 'vin' ? (
          <div>
            <label htmlFor="vin" className="block text-sm font-medium text-gray-700 mb-2">
              Vehicle Identification Number (VIN)
            </label>
            <input
              id="vin"
              type="text"
              value={carData.vin}
              onChange={(e) => handleVINChange(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition font-mono uppercase"
              placeholder="Enter 17-character VIN"
              maxLength={17}
              required
            />
            <p className="mt-2 text-sm text-gray-500">
              {carData.vin.length}/17 characters
            </p>
            <p className="mt-1 text-xs text-gray-400">
              VIN can be found on your dashboard, driver's side door, or vehicle registration
            </p>
          </div>
        ) : (
          <>
            <div>
              <label htmlFor="brand" className="block text-sm font-medium text-gray-700 mb-2">
                Brand <span className="text-red-500">*</span>
              </label>
              <select
                id="brand"
                value={carData.brand}
                onChange={(e) => handleInputChange('brand', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition bg-white"
                required
              >
                <option value="">Select Brand</option>
                {carBrands.map(brand => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>
            </div>

            {carData.brand && (
              <div>
                <label htmlFor="model" className="block text-sm font-medium text-gray-700 mb-2">
                  Model <span className="text-red-500">*</span>
                </label>
                <select
                  id="model"
                  value={carData.model}
                  onChange={(e) => handleInputChange('model', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition bg-white"
                  required
                >
                  <option value="">Select Model</option>
                  {carModels[carData.brand]?.map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>
            )}

            {carData.model && (
              <div>
                <label htmlFor="year" className="block text-sm font-medium text-gray-700 mb-2">
                  Year <span className="text-red-500">*</span>
                </label>
                <select
                  id="year"
                  value={carData.year}
                  onChange={(e) => handleInputChange('year', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition bg-white"
                  required
                >
                  <option value="">Select Year</option>
                  {years.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
            )}

            {carData.year && (
              <div>
                <label htmlFor="submodel" className="block text-sm font-medium text-gray-700 mb-2">
                  Submodel (Optional)
                </label>
                <input
                  id="submodel"
                  type="text"
                  value={carData.submodel}
                  onChange={(e) => handleInputChange('submodel', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="e.g., LE, XLE, Sport, Limited"
                />
                <p className="mt-1 text-xs text-gray-400">
                  Optional: Specify trim level or submodel variant
                </p>
              </div>
            )}
          </>
        )}

        <button
          type="submit"
          className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 shadow-lg hover:shadow-xl mt-6"
        >
          {selectionMethod === 'vin' ? 'Lookup Vehicle' : 'Save Vehicle'}
        </button>
      </form>
    </div>
  )
}

export default CarSelection
