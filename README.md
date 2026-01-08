# Product Cost Management App

A modern, dark-mode focused web application for managing product costs with bulk entry capabilities. Built with Next.js, Tailwind CSS, and shadcn/ui.

## 🚀 Tech Stack

- **Framework:** [Next.js](https://nextjs.org/) (App Router)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)
- **UI Components:** [shadcn/ui](https://ui.shadcn.com/) (Radix UI)
- **Data Grid:** [Glide Data Grid](https://grid.glideapps.com/)
- **State Management:** React Hooks
- **Icons:** [Lucide React](https://lucide.dev/)
- **Theming:** [next-themes](https://github.com/pacocoursey/next-themes)

## ✨ Features

- **Advanced Data Grid:** High-performance, spreadsheet-like interface using Glide Data Grid.
- **Bulk Entry:** Efficiently copy-paste and manage large datasets.
- **Dark Mode:** Fully implementing the Brandflow design system with a strict dark theme.
- **Responsive Design:** Optimized for various screen sizes.
- **Cost Analysis:** Visual indicators for missing costs and validation status.

## 🛠️ Installation

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/ufukkilic-eva/product-cost.git
    cd product-cost
    ```

2.  **Install dependencies:**

    ```bash
    npm install --legacy-peer-deps
    ```

    > **Note:** The `--legacy-peer-deps` flag (or using the included `.npmrc`) is required due to a peer dependency conflict between `marked` and `@glideapps/glide-data-grid`.

3.  **Run the development server:**

    ```bash
    npm run dev
    ```

    Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 📂 Project Structure

- `app/`: Next.js App Router pages and layouts.
- `components/`: Reusable UI components.
    - `components/ui/`: shadcn/ui primitive components.
    - `components/bulk-entry/`: Specialized components for the bulk entry feature.
- `lib/`: Utility functions, type definitions, and validators.
- `public/`: Static assets.

## 🎨 Styling

The project uses a custom implementation of the **Brandflow Design System**, enforcing a cohesive dark mode aesthetic.

- **Global Styles:** defined in `app/globals.css`.
- **Theme Provider:** Wrapped in `app/layout.tsx` to handle theme context.
- **Tailwind Config:** Custom color tokens and extensions in `components.json` and globals.
