import { ProductCostRow, Store } from "@/lib/types";

const FIXED_DATA = [
    { asin: "B0F9BDQ5W8", sku: "Hydration_Passion Fruit_30_US", cost: 8.75 },
    { asin: "B0D7BP2VBL", sku: "IMAX100_US", cost: 5.75 },
    { asin: "B07QL4MLXH", sku: "HB-514-US", cost: 4.5 },
    { asin: "B0F9BB3VLH", sku: "Hydration_Acia Berry_30_US", cost: 8.75 },
    { asin: "B0BLT58P3H", sku: "NZIMMTRI-03USA", cost: 5.08 },
    { asin: "B08W1919RG", sku: "US-SAFE", cost: 6.83 },
    { asin: "B0BHMXBPQ7", sku: "Tripleaction20", cost: 1.64 },
    { asin: "B0DX8MPS2L", sku: "Ferofit500_US", cost: 8.1 },
    { asin: "B0G2D2SM15", sku: "SAFE_US", cost: 1 },
    { asin: "B0874BC68S", sku: "VitC03US", cost: 5.02 },
    { asin: "B0D7BGYTGT", sku: "IMAX30_US", cost: 2.9 },
    { asin: "B087Z7KW2X", sku: "Calcium1AWD", cost: 2.06 },
    { asin: "B0BHZTXVQN", sku: "Alico12", cost: 2.48 },
    { asin: "B0FQM8N1YV", sku: "Greens_US", cost: 5.12 },
    { asin: "B08DKJ2M5D", sku: "IMMUNEUSA03", cost: 1.4 },
    { asin: "B0F3KZ4Q8S", sku: "SUPERAWD", cost: 4.65 },
    { asin: "B0F9B911SP", sku: "Hydration_Passion Fruit_90_US", cost: 23.75 },
    { asin: "B0B9Q8GHQ5", sku: "ALICOSINUM06", cost: 1.24 },
    { asin: "B089J8B7RV", sku: "NZCALUSA03", cost: 4.89 },
    { asin: "B0DKL59T2", sku: "IMMUNEUSA001", cost: 1.4 },
    { asin: "B0B9QFSGQH", sku: "ALLICOSINUM30", cost: 6.2 },
    { asin: "B0F9BC32ZB", sku: "Hydration_Variety Pack_30_US", cost: 1 },
    { asin: "B0BBKSX2QB", sku: "KOFFUS125", cost: 2.21 },
    { asin: "B0FQ9KZX52", sku: "Sport_Caf_US", cost: 3.98 },
    { asin: "B0CLN27K5R", sku: "HBFUS_30", cost: 5.75 },
    { asin: "B0BLT4RD8P", sku: "NZIMMTRI-05USA", cost: 9.19 },
    { asin: "B0874S174B", sku: "NZVITC01", cost: 1.64 },
    { asin: "B088G1FV1Y", sku: "Active03US", cost: 4.89 },
    { asin: "B087Z7KW2X", sku: "NZCALUSA-01", cost: 2.06 },
    { asin: "B0BLT58P3H", sku: "Triple3AWD", cost: 5.08 },
    { asin: "B088G2JZSF", sku: "MV03US", cost: 5 },
    { asin: "B0FQQ4S6HD", sku: "Sport_nc_us", cost: 3.73 },
    { asin: "B0F9BBGY1V", sku: "Hydration_Lemon_30_US", cost: 8.75 },
    { asin: "B088K26ZQK", sku: "MT-DZ16-9LMM", cost: 13.04 },
    { asin: "B0CFS3FCZW", sku: "MCKFUS60", cost: 1.07 },
    { asin: "B0F9BBRWXR", sku: "Hydration_Acia Berry_90_US", cost: 23.75 },
    { asin: "B0DRRF1GFP", sku: "Ferofit100AWD", cost: 2.78 },
    { asin: "B087Z76FFV", sku: "ACTIVEUSA01", cost: 1.59 },
    { asin: "B0F9BDFNM8", sku: "Hydration_Lemon_90_US", cost: 23.75 },
    { asin: "B088G1FV1Y", sku: "OR-45UG-N4OZ", cost: 4.89 },
    { asin: "B07QL4MLXH", sku: "HEMEUSA", cost: 4.5 },
    { asin: "B088G2JZSF", sku: "MVUS03", cost: 5 },
    { asin: "B0874BC68S", sku: "NZVITCO5USA", cost: 5.02 },
    { asin: "B0F3KZ4Q8S", sku: "SuperImmune_US", cost: 4.65 },
    { asin: "B0BBLBY8F6", sku: "MCFUSA12", cost: 3.42 },
];

export const generateMockData = (): ProductCostRow[] => {
    const rows: ProductCostRow[] = [];
    const totalRows = 500;

    const marketplaces = ["DE", "UK", "FR", "IT", "ES", "US"];

    // 1. Add Fixed User Data
    FIXED_DATA.forEach((item, index) => {
        const hasUpdatedAt = Math.random() > 0.3;
        rows.push({
            rowIndex: index + 1,
            asin: item.asin,
            sku: item.sku,
            productCost: item.cost,
            status: "valid",
            errors: [],
            lockedFields: { asin: true, sku: true },
            source: "prefilled",
            originalCost: item.cost,
            productName: `Sample Product ${item.asin}`,
            imageUrl: `https://picsum.photos/seed/${item.asin}/50/50`,
            tags: Math.random() > 0.5 ? ['Best Seller', 'New'] : ['Clearance'],
            marketplace: marketplaces[index % marketplaces.length],
            updatedAt: hasUpdatedAt ? new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000) : null
        });
    });

    // 2. Generate Random Data for the rest
    const categories = ["Apparel", "Footwear", "Accessories", "Home", "Electronics", "Beauty"];
    const subcats = {
        "Apparel": ["T-Shirt", "Jeans", "Jacket", "Sweater", "Dress"],
        "Footwear": ["Sneakers", "Boots", "Sandals", "Heels"],
        "Accessories": ["Belt", "Hat", "Scarf", "Watch"],
        "Home": ["Lamp", "Rug", "Pillow", "Frame"],
        "Electronics": ["Cable", "Case", "Charger"],
        "Beauty": ["Lipstick", "Serum", "Cream"]
    };

    for (let i = rows.length + 1; i <= totalRows; i++) {
        const cat = categories[Math.floor(Math.random() * categories.length)];
        // @ts-expect-error simple mock
        const sub = subcats[cat][Math.floor(Math.random() * subcats[cat].length)];
        const sku = `${cat.substring(0, 3).toUpperCase()}-${sub.toUpperCase()}-${1000 + i}`;
        const asin = `B0${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
        const hasCost = Math.random() > 0.4;
        const cost = hasCost ? Number((Math.random() * 50 + 5).toFixed(2)) : null;

        const hasUpdatedAt = cost && Math.random() > 0.3;
        rows.push({
            rowIndex: i,
            asin,
            sku,
            productCost: cost,
            status: cost ? "valid" : "invalid",
            errors: cost ? [] : [{ field: "productCost", message: "Missing cost" }],
            lockedFields: { asin: true, sku: true },
            source: "prefilled",
            originalCost: cost,
            productName: `${sub} - ${sku}`,
            imageUrl: `https://picsum.photos/seed/${asin}/50/50`,
            tags: Math.random() > 0.7 ? ['Promo'] : [],
            marketplace: marketplaces[Math.floor(Math.random() * marketplaces.length)],
            updatedAt: hasUpdatedAt ? new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000) : null
        });
    }

    return rows;
};

export const mockStores: Store[] = [
    {
        id: "store-1",
        name: "The AutoFlosser",
        imageUrl: "https://picsum.photos/seed/autoflosser/40/40",
        countryCode: "US",
        marketplace: "Amazon.com"
    },
    {
        id: "store-2",
        name: "HealthPlus EU",
        imageUrl: "https://picsum.photos/seed/healthplus/40/40",
        countryCode: "DE",
        marketplace: "Amazon.de"
    },
    {
        id: "store-3",
        name: "VitaStore UK",
        imageUrl: "https://picsum.photos/seed/vitastore/40/40",
        countryCode: "UK",
        marketplace: "Amazon.co.uk"
    },
    {
        id: "store-4",
        name: "NutriWorld FR",
        imageUrl: "https://picsum.photos/seed/nutriworld/40/40",
        countryCode: "FR",
        marketplace: "Amazon.fr"
    },
];
