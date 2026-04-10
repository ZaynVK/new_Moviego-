import { clerkClient } from "@clerk/express";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import User from "../models/User.js";

const getRegisteredUsersCount = async () => {
    const mongoUserCount = await User.countDocuments();

    if (mongoUserCount > 0) {
        return mongoUserCount;
    }

    try {
        const response = await clerkClient.users.getUserList({
            limit: 1,
            offset: 0,
        });

        if (typeof response?.totalCount === "number") {
            return response.totalCount;
        }

        if (typeof response?.total_count === "number") {
            return response.total_count;
        }

        if (Array.isArray(response?.data)) {
            return response.data.length;
        }

        if (Array.isArray(response)) {
            return response.length;
        }
    } catch (error) {
        console.error("Unable to fetch Clerk users count:", error.message);
    }

    return mongoUserCount;
};

//API to check if the user is an admin or not
export const isAdmin = async (req, res) => {
    res.json({ success : true , isAdmin:true})
}

//API to get dashboard data for admin
export const getDashboardData = async (req, res) => {
    try{
        const bookings = await Booking.find({isPaid:true})
        const activeShows = await Show.find({})
            .populate("movie")
            .sort({ showDateTime: 1 });
        const totalUser = await getRegisteredUsersCount();
        const dashboardData = {
            totalBookings : bookings.length,
            totalRevenue : bookings.reduce((acc, booking) => acc + booking.amount, 0),
            activeShows: activeShows.filter((show) => show.movie),
            totalUser ,
             }
        res.json({ success : true , data: dashboardData})
    }
    catch(error){
        console.log(error.message);
        res.json({ success : false , message: error.message})
    }
}


//API to get all shows 
export const getAllShows = async (req, res) => {
    try{
        const shows = await Show.find({})
            .populate("movie")
            .sort({showDateTime:1});
        res.json({ success : true , shows: shows.filter((show) => show.movie)}) 
    }
    catch(error){
        console.log(error.message);
        res.json({ success : false , message: error.message})
    }
}

//API to get all bookings
export const getAllBookings = async (req, res) => {
    try{
        const bookings = await Booking.find({}).populate("user").populate({
            path: "show",
            populate: {
              path: "movie",
            },
        }).sort({ createdAt: -1 });
        res.json({ success : true , bookings}); 
    }
    catch(error){
        console.log(error.message);
        res.json({ success : false , message: error.message});
    }
}
