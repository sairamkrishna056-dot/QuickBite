
const mongoose = require("mongoose");
require("dotenv").config();

const User = require("./models/User");
const Restaurant = require("./models/Restaurant");
const Food = require("./models/Food");

const restaurantData = [
  {
    name: "MV Royal Spice",
    description: "Authentic Indian cuisine with delicious biryanis and curries.",
    cuisines: ["Indian", "Biryani", "North Indian"],
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900",
    foods: [
      ["Chicken Dum Biryani", "Traditional chicken dum biryani with aromatic spices", 220, "Biryani", "photo-1563379091339-03246963d96c"],
      ["Mutton Biryani", "Rich mutton biryani cooked with basmati rice", 280, "Biryani", "photo-1633945274405-b6c8069047b0"],
      ["Paneer Biryani", "Flavourful paneer biryani with Indian spices", 190, "Biryani", "photo-1589301760014-d929f3979dbc"],
      ["Chicken 65", "Crispy spicy chicken starter", 210, "Starters", "photo-1604908176997-125f25cc6f3d"],
      ["Chicken Tikka", "Grilled chicken pieces with tandoori spices", 240, "Starters", "photo-1599487488170-d11ec9c172f0"],
      ["Butter Chicken", "Chicken cooked in creamy tomato gravy", 250, "Curries", "photo-1603894584373-5ac82b2ae398"],
      ["Paneer Butter Masala", "Paneer cubes in rich buttery gravy", 190, "Curries", "photo-1631452180519-c014fe946bc7"],
      ["Veg Fried Rice", "Fried rice with fresh vegetables", 150, "Rice", "photo-1603133872878-684f208fb84b"],
      ["Chicken Fried Rice", "Fried rice with chicken and vegetables", 180, "Rice", "photo-1512058564366-18510be2db19"],
      ["Gulab Jamun", "Soft milk-solid sweets in sugar syrup", 80, "Desserts", "photo-1666190092159-7c4e7c2c1b3d"]
    ]
  },
  {
    name: "Spice Magic",
    description: "A variety of spicy Indian and Chinese favourites.",
    cuisines: ["Indian", "Chinese", "Continental"],
    image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=900",
    foods: [
      ["Hyderabadi Chicken Biryani", "Spicy Hyderabadi-style chicken biryani", 230, "Biryani", "photo-1563379091339-03246963d96c"],
      ["Special Mutton Biryani", "Tender mutton with aromatic basmati rice", 290, "Biryani", "photo-1633945274405-b6c8069047b0"],
      ["Chilli Chicken", "Indo-Chinese chicken tossed in chilli sauce", 200, "Starters", "photo-1604908176997-125f25cc6f3d"],
      ["Chicken Manchurian", "Chicken tossed in Manchurian sauce", 210, "Starters", "photo-1562967916-eb82221dfb92"],
      ["Veg Manchurian", "Vegetable dumplings in spicy sauce", 160, "Starters", "photo-1512058564366-18510be2db19"],
      ["Schezwan Fried Rice", "Fried rice with hot Schezwan sauce", 170, "Rice", "photo-1603133872878-684f208fb84b"],
      ["Chicken Noodles", "Stir-fried noodles with chicken", 180, "Noodles", "photo-1585032226651-759b368d7246"],
      ["Paneer Chilli", "Crispy paneer tossed with capsicum and chilli", 190, "Starters", "photo-1631452180519-c014fe946bc7"],
      ["Egg Fried Rice", "Fried rice with scrambled eggs", 150, "Rice", "photo-1512058564366-18510be2db19"],
      ["Chocolate Brownie", "Rich chocolate brownie dessert", 110, "Desserts", "photo-1606313564200-e75d5e30476c"]
    ]
  },
  {
    name: "Suprabath",
    description: "Fresh South Indian breakfast and traditional meals.",
    cuisines: ["South Indian", "Breakfast", "Vegetarian"],
    image: "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=900",
    foods: [
      ["Masala Dosa", "Crispy dosa filled with potato masala", 90, "Breakfast", "photo-1589301760014-d929f3979dbc"],
      ["Plain Dosa", "Traditional crispy South Indian dosa", 65, "Breakfast", "photo-1630383249896-424e482df921"],
      ["Idli Sambar", "Soft idlis served with sambar and chutney", 60, "Breakfast", "photo-1589301760014-d929f3979dbc"],
      ["Mysore Masala Dosa", "Spicy Mysore chutney dosa with potato filling", 110, "Breakfast", "photo-1630383249896-424e482df921"],
      ["Onion Uttapam", "Soft uttapam topped with onions", 95, "Breakfast", "photo-1589301760014-d929f3979dbc"],
      ["Pesarattu", "Traditional green gram dosa", 85, "Breakfast", "photo-1630383249896-424e482df921"],
      ["Poori Masala", "Fluffy pooris served with potato curry", 90, "Breakfast", "photo-1626132647523-66f5bf380027"],
      ["Medu Vada", "Crispy lentil fritters with chutney", 65, "Breakfast", "photo-1589301760014-d929f3979dbc"],
      ["Veg Meals", "Traditional South Indian rice meal", 140, "Meals", "photo-1547592180-85f173990554"],
      ["Filter Coffee", "Traditional South Indian filter coffee", 40, "Beverages", "photo-1461023058943-07fcbe16d735"]
    ]
  },
  {
    name: "Paradise",
    description: "A special selection of biryanis and Indian delicacies.",
    cuisines: ["Hyderabadi", "Biryani", "Indian"],
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900",
    foods: [
      ["Paradise Chicken Biryani", "Classic chicken biryani with fragrant rice", 250, "Biryani", "photo-1563379091339-03246963d96c"],
      ["Paradise Mutton Biryani", "Mutton biryani with traditional spices", 310, "Biryani", "photo-1633945274405-b6c8069047b0"],
      ["Chicken Tikka Kebab", "Smoky grilled chicken tikka", 240, "Starters", "photo-1599487488170-d11ec9c172f0"],
      ["Tangdi Kebab", "Juicy chicken leg kebabs", 260, "Starters", "photo-1604908176997-125f25cc6f3d"],
      ["Chicken Shorba", "Traditional spiced chicken soup", 100, "Soups", "photo-1547592180-85f173990554"],
      ["Mutton Curry", "Tender mutton cooked in Indian gravy", 280, "Curries", "photo-1603894584373-5ac82b2ae398"],
      ["Butter Naan", "Soft naan with butter", 45, "Breads", "photo-1601050690597-df0568f70950"],
      ["Chicken 65", "Spicy crispy chicken starter", 220, "Starters", "photo-1604908176997-125f25cc6f3d"],
      ["Double Ka Meetha", "Traditional Hyderabadi bread dessert", 100, "Desserts", "photo-1606313564200-e75d5e30476c"],
      ["Mango Lassi", "Chilled creamy mango yogurt drink", 90, "Beverages", "photo-1461023058943-07fcbe16d735"]
    ]
  },
  {
    name: "Zazu",
    description: "Modern dining with Indian, Chinese and continental dishes.",
    cuisines: ["Continental", "Chinese", "Indian"],
    image: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=900",
    foods: [
      ["Margherita Pizza", "Classic pizza with mozzarella and tomato", 220, "Pizza", "photo-1513104890138-7c749659a591"],
      ["Farmhouse Pizza", "Pizza topped with fresh vegetables", 280, "Pizza", "photo-1579751626657-72bc17010498"],
      ["Chicken Burger", "Grilled chicken burger with fresh vegetables", 190, "Burgers", "photo-1568901346375-23c9450c58cd"],
      ["Veg Burger", "Vegetable patty burger with cheese", 150, "Burgers", "photo-1550547660-d9450f859349"],
      ["White Sauce Pasta", "Creamy white sauce pasta", 210, "Pasta", "photo-1473093295043-cdd812d0e601"],
      ["Red Sauce Pasta", "Pasta in rich tomato sauce", 200, "Pasta", "photo-1473093295043-cdd812d0e601"],
      ["Chicken Wings", "Crispy chicken wings with sauce", 230, "Starters", "photo-1608039829572-78524f79c4c7"],
      ["French Fries", "Golden crispy potato fries", 100, "Starters", "photo-1573080496219-bb080dd4f877"],
      ["Chocolate Milkshake", "Thick chocolate milkshake", 130, "Beverages", "photo-1572490122747-3968b75cc699"],
      ["Chocolate Lava Cake", "Warm chocolate cake with molten centre", 140, "Desserts", "photo-1606313564200-e75d5e30476c"]
    ]
  },
  {
    name: "Almas",
    description: "Delicious grilled dishes, kebabs and Indian specialities.",
    cuisines: ["Mughlai", "Indian", "Grills"],
    image: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=900",
    foods: [
      ["Almas Special Chicken Biryani", "Special chicken biryani with aromatic spices", 240, "Biryani", "photo-1563379091339-03246963d96c"],
      ["Mutton Rogan Josh", "Mutton cooked in rich Kashmiri-style gravy", 300, "Curries", "photo-1633945274405-b6c8069047b0"],
      ["Chicken Seekh Kebab", "Minced chicken kebabs with spices", 220, "Starters", "photo-1599487488170-d11ec9c172f0"],
      ["Chicken Malai Tikka", "Creamy grilled chicken tikka", 250, "Starters", "photo-1604908176997-125f25cc6f3d"],
      ["Tandoori Chicken", "Traditional roasted chicken with spices", 280, "Grills", "photo-1599487488170-d11ec9c172f0"],
      ["Chicken Curry", "Chicken cooked in traditional Indian gravy", 220, "Curries", "photo-1603894584373-5ac82b2ae398"],
      ["Dal Tadka", "Yellow lentils tempered with Indian spices", 140, "Curries", "photo-1547592180-85f173990554"],
      ["Garlic Naan", "Soft naan flavoured with garlic", 55, "Breads", "photo-1601050690597-df0568f70950"],
      ["Chicken Pulao", "Fragrant rice cooked with chicken", 190, "Rice", "photo-1512058564366-18510be2db19"],
      ["Caramel Custard", "Smooth caramel custard dessert", 100, "Desserts", "photo-1606313564200-e75d5e30476c"]
    ]
  }
];

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected");

    // Set this in .env to select the correct restaurant owner.
    const ownerEmail = process.env.SEED_OWNER_EMAIL;

    if (!ownerEmail) {
      throw new Error(
        "Add SEED_OWNER_EMAIL to your .env file using your restaurant owner's email."
      );
    }
console.log("Seed email:", process.env.SEED_OWNER_EMAIL);

const users = await User.find({}, "name email role").lean();

console.log("Registered users:");
console.table(users);
    const owner = await User.findOne({
      email: ownerEmail.toLowerCase(),
      role: "restaurant"
    });

    if (!owner) {
      throw new Error(
        "Restaurant owner account not found. Check SEED_OWNER_EMAIL."
      );
    }

    const address =
      process.env.SEED_RESTAURANT_ADDRESS ||
      "Bhimavaram, Andhra Pradesh, India (demo address)";

    let totalFoods = 0;

    for (const data of restaurantData) {
      const { foods, ...restaurantFields } = data;

      const restaurant = await Restaurant.findOneAndUpdate(
        {
          name: restaurantFields.name,
          owner: owner._id
        },
        {
          $set: {
            ...restaurantFields,
            owner: owner._id,
            address,
            isOpen: true
          }
        },
        {
          new: true,
          upsert: true,
          runValidators: true
        }
      );

      const operations = foods.map(
        ([name, description, price, category, imageId]) => ({
          updateOne: {
            filter: {
              restaurant: restaurant._id,
              name
            },
            update: {
              $set: {
                restaurant: restaurant._id,
                name,
                description,
                price,
                category,
                image: `https://images.unsplash.com/${imageId}?w=600`,
                isAvailable: true
              }
            },
            upsert: true
          }
        })
      );

      await Food.bulkWrite(operations);

      totalFoods += foods.length;

      console.log(
        `Created/updated: ${restaurant.name} - ${foods.length} food items`
      );
    }

    console.log("--------------------------------");
    console.log("QUICKBITE DATABASE SEED COMPLETED");
    console.log(`Restaurants: ${restaurantData.length}`);
    console.log(`Food items: ${totalFoods}`);
    console.log("--------------------------------");

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("SEED ERROR:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedDatabase();
