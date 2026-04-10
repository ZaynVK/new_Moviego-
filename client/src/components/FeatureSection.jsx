import { ArrowRight } from 'lucide-react'
import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import MovieCard from './MovieCard'
import { useAppContext } from '../context/AppContext'

const FeatureSection = () => {
    const navigate = useNavigate()
    const [visibleCount, setVisibleCount] = useState(4)
    const [currentIndex, setCurrentIndex] = useState(0)
    const [isTransitioning, setIsTransitioning] = useState(true)

    useEffect(() => {
        const updateVisibleCount = () => {
            if (window.innerWidth < 640) {
                setVisibleCount(1)
                return
            }
            if (window.innerWidth < 1024) {
                setVisibleCount(2)
                return
            }
            setVisibleCount(4)
        }

        updateVisibleCount()
        window.addEventListener('resize', updateVisibleCount)
        return () => window.removeEventListener('resize', updateVisibleCount)
    }, [])
    const { shows } = useAppContext();
    const carouselData = useMemo(
        () => [...shows, ...shows.slice(0, visibleCount)],
        [shows, visibleCount]
    )

    useEffect(() => {
        if (!shows.length) return undefined

        const timer = setInterval(() => {
            setCurrentIndex((prev) => prev + 1)
            setIsTransitioning(true)
        }, 4000)

        return () => clearInterval(timer)
    }, [shows.length])

    useEffect(() => {
        if (currentIndex !== shows.length) return

        const resetTimer = setTimeout(() => {
            setIsTransitioning(false)
            setCurrentIndex(0)
            requestAnimationFrame(() => {
                requestAnimationFrame(() => setIsTransitioning(true))
            })
        }, 700)

        return () => clearTimeout(resetTimer)
    }, [currentIndex, shows.length])

    return (
        <section className='relative px-6 md:px-16 lg:px-24 xl:px-44 overflow-hidden py-6'>

            <div className='relative z-10 flex items-end justify-between gap-6 pt-16 pb-8'>
                <div>
                    <p className='text-[11px] font-medium uppercase tracking-[0.26em] text-black/40'>In Theaters</p>
                    <h2 className='mt-3 text-3xl font-semibold tracking-[-0.03em] text-black md:text-4xl'>Now Showing</h2>
                </div>
                <button
                    onClick={() => navigate('/movies')}
                    className='group flex items-center gap-2 text-sm text-black/60 hover:text-black transition cursor-pointer'
                >
                    View All
                    <ArrowRight className='group-hover:translate-x-1 transition w-4 h-4' />
                </button>
            </div>

            <div className='pointer-events-none absolute left-0 top-[7.25rem] z-20 hidden h-[22rem] w-24 bg-gradient-to-r from-[#fffdfa] to-transparent lg:block' />
            <div className='pointer-events-none absolute right-0 top-[7.25rem] z-20 hidden h-[22rem] w-24 bg-gradient-to-l from-[#fffdfa] to-transparent lg:block' />
            <div className='relative z-10 mt-2 overflow-hidden -mx-6 md:-mx-16 lg:-mx-24 xl:-mx-44 px-3 md:px-6 lg:px-8 pt-3 pb-6'>
                <div
                    className={`flex ${isTransitioning ? 'transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)]' : ''}`}
                    style={{
                        transform: `translateX(-${currentIndex * (100 / visibleCount)}%)`,
                    }}
                >
                    {carouselData.map((show, index) => (
                        <div
                            key={`${show._id}-${index}`}
                            className='shrink-0 px-3'
                            style={{ flexBasis: `${100 / visibleCount}%` }}
                        >
                            <MovieCard movie={show} index={index % visibleCount} />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}

export default FeatureSection
