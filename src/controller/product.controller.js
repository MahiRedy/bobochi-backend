const bcrypt = require("bcryptjs");
const { errorLog } = require("../utils/error-logger.js");
const Database = require("../../config/db-classes");

const db = new Database();

// Get Popular Product
exports.getPopularProducts = async (req, res) => {
  try {
    // Find user by email and password
    const product = await db
      .select(
        "products",
        [
          "id",
          "category_id",
          "title",
          "slug",
          "main_image",
          "price",
          "compare_at_price",
          "rating",
        ],
        { status: 1 }
      )
      .execute();

    if (product?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Successssss",
        data: product,
      });
    } else {
      res
        .status(400)
        .json({ status: false, message: "No Popular Product Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

// Get Product By Slug
exports.getProductBySlug = async (req, res) => {
  const { slug } = req.params;
  console.log("slug", slug);
  try {
    // Find user by email and password

    // const sqlQUery = `SELECT products.id, products.sku,products.rating, products.category_id, products.title, products.slug, products.main_image, products.price, products.compare_at_price, products.short_description, products.description, products.created_at, products.status, categories.status,categories.id, files.id AS file_id, files.file_name, files.file_path, files.type FROM products INNER JOIN categories ON products.category_id = categories.id LEFT JOIN files ON files.product_id = products.id AND files.type = 'product' WHERE products.slug = ?  AND products.status = 1 AND categories.status = 1;`;

    const sqlQUery = `SELECT products.id, products.sku,products.rating, products.category_id, products.title, products.slug, products.main_image,products.images,products.category_id, products.price, products.compare_at_price, products.short_description, products.description, products.created_at, products.status, categories.status,categories.id FROM products INNER JOIN categories ON products.category_id = categories.id WHERE products.slug = ?  AND products.status = 1 AND categories.status = 1;`;
    const sqlParams = [slug];

    const product = await db.rowquery(sqlQUery, sqlParams).execute();

    // const oldproduct = await db
    //   .select(
    //     "products",
    //     [
    //       "products.id",
    //       "products.category_id",
    //       "products.title",
    //       "products.slug",
    //       "products.main_image",
    //       "products.price",
    //       "products.compare_at_price",
    //       "products.short_description",
    //       "products.description",
    //       "products.created_at",
    //     ],
    //     {
    //       "products.slug": slug, // Filter in WHERE clause
    //       "products.status": 0,
    //     }
    //   )
    //   .join("INNER", "categories", "products.category_id = categories.id", {
    //     "categories.status": 0, // Join-specific condition
    //   })
    //   .execute();

    console.log("product", product);

    
    // console.log("product[0].rating", product[0].rating);
    if (product?.length > 0) {
     

       const reviewQUery = `SELECT id, full_name, rating, message, status FROM reviews WHERE product_id = ? AND status = 1;`;
    const reviewParams = [product[0].id];

    const reviews = await db.rowquery(reviewQUery, reviewParams).execute();

    console.log("()(((reviews", reviews);

    var review_count = 0;

    if (reviews?.length > 0) {
      review_count = reviews.length;
    }
      res.status(200).json({
        status: true,
        message: "Success",
        data: {
          id: product[0].id,
          title: product[0].title,
          category_id: product[0].category_id,
          sku: product[0].sku,
          slug: product[0].slug,
          main_image: product[0].main_image,
          images: JSON.parse(product[0].images),
          price: product[0].price,
          compare_at_price: product[0].compare_at_price,
          short_description: product[0].short_description,
          description: product[0].description,
          quantity: product[0].quantity,
          review_count: review_count,
          reviews: reviews,
          rating: product[0].rating,
        },
      });
    } else {
      res.status(400).json({ status: false, message: "No Product Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

// Get Product Catalog
exports.getProductCataglog = async (req, res) => {
  // let { price_min, price_max, availability, rating_min, sort_by } = req.query;
  let { availability, price, rating, sort } = req.query;

  try {
    let query = "SELECT * FROM products WHERE status=1"; // Base query

    // let params = [];

    let values = [];

    // Apply filters based on query params
    if (availability) {
      query += ` AND availability IN (${availability
        .split(",")
        .map(() => "?")
        .join(",")})`;
      values.push(...availability.split(","));
    }

    if (price) {
      query += ` AND (${price
        .split(",")
        .map((range) => {
          const [min, max] = range.split("-");
          values.push(min, max);
          return "price BETWEEN ? AND ?";
        })
        .join(" OR ")})`;
    }

    if (rating) {
      query += ` AND rating >= ?`;
      values.push(Math.min(...rating.split(",")));
    }

    // Apply sorting based on query param
    if (sort) {
      if (sort === "name_asc") query += " ORDER BY name ASC";
      if (sort === "name_desc") query += " ORDER BY name DESC";
      if (sort === "price_low") query += " ORDER BY price ASC";
      if (sort === "price_high") query += " ORDER BY price DESC";
    }

    const product = await db
      .select("products", [
        "id",
        "title",
        "main_image",
        "price",
        "compare_at_price",
        "slug",
        "rating",
      ])
      .execute();

    if (product?.length > 0) {
      if (availability || price || rating || sort) {
        const productFilter = await db.rowquery(query, values).execute();
        if (productFilter?.length > 0) {
          console.log("yuppii", availability, price, rating, sort);
          res.status(200).json({
            status: true,
            message: "Success",
            data: productFilter,
          });
        } else {
          console.log("failed", availability, price, rating, sort);
          res.status(200).json({ status: false, message: "No Product Found" });
        }
      } else {
        res.status(200).json({
          status: true,
          message: "Success",
          data: product,
        });
      }
    } else {
      res.status(400).json({ status: false, message: "No Product Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

//  States & Cities
// Get States
exports.getStates = async (req, res) => {
  try {
    // Find user by email and password
    const states = await db
      .select("states", ["id", "name", "country_id"], { country_id: 105 })
      .execute();

    if (states?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: states,
      });
    } else {
      res.status(400).json({ status: false, message: "No State Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

// Get City By State Id
exports.getCity = async (req, res) => {
  const { state } = req.params;
  try {
    // Find user by email and password
    const cities = await db
      .select("cities", ["id", "city", "state_id"], { state_id: state })
      .execute();

    if (cities?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: cities,
      });
    } else {
      res.status(200).json({ status: false, message: "No City Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

exports.getShiprocketProduct = async (req, res) => {
  const { state } = req.params;
  try {
    // Find user by email and password
    const cities = await db
      .select("cities", ["id", "city", "state_id"], { state_id: state })
      .execute();


    const options = [
      {
        name: "Color",
        values: ["White", "Black", "Pebble Grey", "Aqua Breeze", "Cloudy Sky", "Pastel Pink", "Sand Dune", "Dusty Mint Green", "Buttercream Bliss", "Dusty Pink"],
      },
      {
        name: "Size",
        values: ["4-5 Yrs", "5-6 Yrs", "6-7 Yrs", "7-8 Yrs", "9-10 Yrs"],
      },
    ];

   const variants = [
  {
    id: 5,
    title: "Bobochi White Signature Logo Tshirt",
    price: "899.00",
    compare_at_price: "1599.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "White", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/3/1.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 6,
    title: "Bobochi Black Signature Logo Tshirt",
    price: "899.00",
    compare_at_price: "1599.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Black", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/6/1.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 9,
    title: "Bobochi Pebble Gray Signature Logo Tshirt",
    price: "899.00",
    compare_at_price: "1599.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Pebble Gray", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/4/1.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 11,
    title: "Bobochi Aqua Breeze Signature Logo Tshirt",
    price: "899.00",
    compare_at_price: "1599.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Aqua Breeze", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/5/1.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 7,
    title: "Bobochi Cloudy Sky Signature Logo Tshirt",
    price: "899.00",
    compare_at_price: "1599.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Cloudy Sky", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/10/1.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 6,
    title: "Bobochi Pastel Pink Signature Logo Tshirt",
    price: "899.00",
    compare_at_price: "1599.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Pastel Pink", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/9/1.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 13,
    title: "Bobochi Sand Dune Signature Logo Tshirt",
    price: "899.00",
    compare_at_price: "1599.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Sand Dune", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/8/1.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 12,
    title: "Bobochi Dusty Pink Signature Logo Tshirt",
    price: "899.00",
    compare_at_price: "1599.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Dusty Pink", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/7/1.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 8,
    title: "Bobochi Dusty Mint Green Signature Logo Tshirt",
    price: "899.00",
    compare_at_price: "1599.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Dusty Mint Green", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/1/1.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 10,
    title: "Bobochi Buttercream Bliss Signature Logo Tshirt",
    price: "899.00",
    compare_at_price: "1599.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Buttercream Bliss", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/2/1.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },

  // ---------------- SWEATSHIRTS ----------------

  {
    id: 15,
    title: "Bobochi Pastel Pink Signature Logo SweatShirt",
    price: "1499.00",
    compare_at_price: "2499.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Pastel Pink", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/st/5/IMG_7272.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 16,
    title: "Bobochi Pebble Grey Signature Logo SweatShirt",
    price: "1499.00",
    compare_at_price: "2499.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Pebble Grey", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/st/4/IMG_7266.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 17,
    title: "Bobochi Buttercream Signature Logo SweatShirt",
    price: "1499.00",
    compare_at_price: "2499.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Buttercream", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/st/3/IMG_7260.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 18,
    title: "Bobochi Pastel Blue Signature Logo SweatShirt",
    price: "1499.00",
    compare_at_price: "2499.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Pastel Blue", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/st/2/IMG_7254.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
  {
    id: 19,
    title: "Bobochi Black Signature Logo SweatShirt",
    price: "1499.00",
    compare_at_price: "2499.00",
    sku: "BBC-T-2025-16189",
    quantity: 100,
    created_at: "2025-11-07T09:50:12-05:00",
    updated_at: "2025-11-07T09:50:12-05:00",
    taxable: true,
    option_values: { Color: "Black", Size: "4-5 Yrs" },
    grams: 500,
    image: { src: "https://www.bobochi.in/products/st/1/IMG_7140.JPG" },
    weight: 0.5,
    weight_unit: "kg",
  },
];


    const products = [
      {
        id: 5,
        title: "Bobochi White Signature Logo Tshirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-white-signature-logo-tshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/3/1.JPG",
        },
      },
      {
        id: 6,
        title: "Bobochi Black Signature Logo Tshirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-black-signature-logo-tshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/6/1.JPG",
        },
      },
      {
        id: 9,
        title: "Bobochi Pebble Gray Signature Logo Tshirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-pebble-gray-signature-logo-tshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/4/1.JPG",
        },
      },
      {
        id:11,
        title: "Bobochi Aqua Breeze Signature Logo Tshirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-aqua-breeze-signature-logo-tshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/5/1.JPG",
        },
      },
      {
        id: 7,
        title: "Bobochi Cloudy Sky Signature Logo Tshirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-cloudy-sky-signature-logo-tshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/10/1.JPG",
        },
      },
      {
        id: 6,
        title: "Bobochi Pastel Pink Signature Logo Tshirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-pastel-pink-signature-logo-tshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/9/1.JPG",
        },
      },
      {
        id: 13,
        title: "Bobochi Sand Dune Signature Logo Tshirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-sand-dune-signature-logo-tshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/8/1.JPG",
        },
      },
      {
        id: 12,
        title: "Bobochi Dusty Pink Signature Logo Tshirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-dusty-pink-signature-logo-tshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/7/1.JPG",
        },
      },
      {
        id: 8,
        title: "Bobochi Dusty Mint Green Signature Logo Tshirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-dusty-mint-green-signature-logo-tshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/1/1.JPG",
        },
      },
      {
        id: 10,
        title: "Bobochi Buttercream Bliss Signature Logo Tshirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-buttercream-bliss-signature-logo-tshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/2/1.JPG",
        },
      },
      {
        id: 15,
        title: "Bobochi Pastel Pink Signature Logo SweatShirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-pastel-pink-signature-logo-sweatshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/st/5/IMG_7272.JPG",
        },
      },
      {
        id: 16,
        title: "Bobochi Pebble Grey Signature Logo SweatShirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-pebble-grey-signature-logo-sweatshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/st/4/IMG_7266.JPG",
        },
      },
      {
        id: 17,
        title: "Bobochi Buttercream Signature Logo SweatShirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-buttercream-signature-logo-sweatshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/st/3/IMG_7260.JPG",
        },
      },
      {
        id: 18,
        title: "Bobochi Pastel Blue Signature Logo SweatShirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-pastel-blue-signature-logo-sweatshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/st/2/IMG_7254.JPG",
        },
      },
      {
        id: 19,
        title: "Bobochi Black Signature Logo SweatShirt",
        body_html:
          "<p>Crafted with care from a premium blend of 47.5% Lyocell, 45.5% Cotton, and 7% Spandex, BoBoChi garments are designed to keep your little one comfy, free, and full of joy. The breathable fabric offers the perfect mix of softness, stretch, and durability—ideal for active kids and sensitive skin.</p>",
        vendor: "Bobochi",
        product_type: "T-Shirts",
        created_at: "2025-11-07T09:50:12-05:00",
        handle: "bobochi-black-signature-logo-sweatshirt",
        updated_at: "2025-11-07T09:50:12-05:00",
        tags: "Soft, Stylish, Sustainable, Comfortable, Luxurious, Breathable, Eco-Friendly",
        status: "active",
        variants: variants,
        options: options,
        image: {
          src: "https://www.bobochi.in/products/st/1/IMG_7140.JPG",
        },
      },
    ];

    res.status(200).json({
      data: {
        total: 10,
        products: products,
      },
    });
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};
exports.getShiprocketCollection = async (req, res) => {
  const { state } = req.params;
  try {
    // Find user by email and password

    const collections = [
      {
        id: 1,
        updated_at: "2025-10-03T13:19:52-04:00",
        body_html:
          "<p>BoBoChi T-Shirts are designed to keep your little one comfy, free, and full of joy.</p>",
        handle: "tshirts",
        image: {
          src: "https://www.bobochi.in/products/6/1.JPG",
        },
        title: "T-Shirts",
        created_at: "2025-10-03T13:19:52-04:00",
      },
      {
        id: 2,
        updated_at: "2025-10-03T13:19:52-04:00",
        body_html:
          "<p>BoBoChi SweatShirts are designed to keep your little one comfy, free, and full of joy.</p>",
        handle: "sweatshirt",
        image: {
          src: "https://www.bobochi.in/products/st/1/IMG_7140.JPG",
        },
        title: "Sweat Shirt",
        created_at: "2025-10-03T13:19:52-04:00",
      },
    ];

    res.status(200).json({
      data: {
        total: 1,
        collections: collections,
      },
    });
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};
exports.getShiprocketProductByCollection = async (req, res) => {
  const { state } = req.params;
  try {
    // Find user by email and password
    const cities = await db
      .select("cities", ["id", "city", "state_id"], { state_id: state })
      .execute();

    if (cities?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: cities,
      });
    } else {
      res.status(200).json({ status: false, message: "No City Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};
