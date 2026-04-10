import { ChartLineIcon, IndianRupeeIcon, PlayCircleIcon, StarIcon, UsersIcon } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import BlurCircle from '../../components/BlurCircle'
import Loading from '../../components/Loading'
import Title from '../../components/admin/Title'
import { useAppContext } from '../../context/AppContext'

const Dashboard = () => {
  const { axios, getToken } = useAppContext()

  const [dashboardData, setDashboardData] = useState({
    totalBookings: 0,
    totalRevenue: 0,
    activeShows: [],
    totalUser: 0,
  })
  const [loading, setLoading] = useState(true)

  const dashboardCards = [
    { title: 'Total Bookings', value: dashboardData.totalBookings || 0, icon: ChartLineIcon },
    { title: 'Total Revenue', value: dashboardData.totalRevenue || 0, icon: IndianRupeeIcon },
    { title: 'Active Shows', value: dashboardData.activeShows.length || 0, icon: PlayCircleIcon },
    { title: 'Total Users', value: dashboardData.totalUser || 0, icon: UsersIcon },
  ]

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const token = await getToken()
      const { data } = await axios.get('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!data.success) {
        throw new Error(data.message || 'Unable to load dashboard data.')
      }

      setDashboardData({
        totalBookings: data.data?.totalBookings || 0,
        totalRevenue: data.data?.totalRevenue || 0,
        activeShows: data.data?.activeShows || [],
        totalUser: data.data?.totalUser || 0,
      })
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast.error(error.response?.data?.message || error.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  const formatShowDate = (date) =>
    new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })

  useEffect(() => {
    fetchDashboardData()
  }, [])

  if (loading) {
    return <Loading />
  }

  return (
    <>
      <Title text1="Admin" text2="Dashboard" />

      <div className="relative mt-6 flex flex-wrap gap-4">
        <BlurCircle top="-100px" left="0" />
        <div className="relative z-10 flex w-full flex-wrap gap-4">
          {dashboardCards.map((card) => (
            <div
              key={card.title}
              className="flex w-full items-center justify-between rounded-md border border-primary/20 bg-primary/10 px-4 py-3 sm:max-w-52"
            >
              <div>
                <h1 className="text-sm text-gray-600">{card.title}</h1>
                <p className="mt-1 text-xl font-medium">{card.value}</p>
              </div>
              <card.icon className="h-6 w-6 text-primary" />
            </div>
          ))}
        </div>
      </div>

      <p className="mt-10 text-lg font-medium">Active Shows</p>

      <div className="relative mt-4 flex flex-wrap gap-6">
        <BlurCircle top="100px" left="-10%" />
        {dashboardData.activeShows.map((show) => (
          <div
            key={show._id}
            className="relative z-10 w-full overflow-hidden rounded-lg border border-primary/20 bg-primary/10 pb-3 transition duration-300 hover:-translate-y-1 sm:w-56"
          >
            <img
              src={show.movie.poster_path}
              alt={show.movie.title}
              className="h-60 w-full object-cover"
            />
            <p className="truncate p-2 font-medium">{show.movie.title}</p>

            <div className="flex items-center justify-between px-2">
              <p className="flex items-center gap-1 text-lg font-medium">
                <IndianRupeeIcon className="h-4 w-4" />
                {show.showPrice}
              </p>
              <p className="mt-1 flex items-center gap-1 pr-1 text-sm text-gray-500">
                <StarIcon className="h-4 w-4 fill-primary text-primary" />
                {show.movie.vote_average.toFixed(1)}
              </p>
            </div>

            <p className="px-2 pt-2 text-sm text-gray-500">{formatShowDate(show.showDateTime)}</p>
          </div>
        ))}
      </div>
    </>
  )
}

export default Dashboard
