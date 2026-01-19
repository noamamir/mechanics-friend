# Mechanics Friend

AI helper for DIY mechanics to work on their car.

## Features

- User authentication with email/password login
- Car selection by:
  - Brand, Model, Year, and Submodel (manual selection)
  - VIN lookup (17-character Vehicle Identification Number)

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:5173`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling
- **React Router** - Navigation

## Project Structure

```
src/
  ├── components/     # Reusable components
  │   └── CarSelection.tsx
  ├── pages/          # Page components
  │   └── LoginPage.tsx
  ├── App.tsx         # Main app component with routing
  ├── main.tsx        # Entry point
  └── index.css       # Global styles
```

## Next Steps

- Add backend API integration for authentication
- Integrate with VIN decoding API
- Add car database/API for brand/model/year lookup
- Create dashboard for saved vehicles
- Add maintenance tracking features
