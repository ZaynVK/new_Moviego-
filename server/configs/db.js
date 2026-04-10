import mongoose from "mongoose";
import dns from "node:dns";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });
dns.setServers(["1.1.1.1", "8.8.8.8"]);

let connectionPromise;

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (connectionPromise) {
        return connectionPromise;
    }

    const mongoUri = process.env.MONGODB_URI?.trim();

    if (!mongoUri) {
        throw new Error('MONGODB_URI is missing. Check server/.env');
    }

    connectionPromise = mongoose.connect(mongoUri)
        .then((connection) => {
            console.log('Database Connected');
            return connection;
        })
        .catch((error) => {
            connectionPromise = null;

            if (error.message.includes('querySrv')) {
                console.error('Database connection failed: MongoDB Atlas DNS lookup failed. Check your internet, DNS settings, VPN/firewall, and Atlas Network Access IP whitelist.');
                console.error(`Details: ${error.message}`);
            } else {
                console.error(`Database connection failed: ${error.message}`);
            }

            throw error;
        });

    return connectionPromise;
};

export default connectDB;
