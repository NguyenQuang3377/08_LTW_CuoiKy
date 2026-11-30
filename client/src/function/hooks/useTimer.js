import { useEffect, useRef, useState } from 'react'

export default function useTimer(initialSeconds, onExpire) {
  const [seconds, setSeconds] = useState(initialSeconds)
  const expireRef = useRef(onExpire)

  useEffect(() => { expireRef.current = onExpire }, [onExpire])

  useEffect(() => {
    const timer = setInterval(() => setSeconds(value => {
      if (value === 0) return 0
      if (value <= 1) {
        expireRef.current?.()
        return 0
      }
      return value - 1
    }), 1000)
    return () => clearInterval(timer)
  }, [])

  return seconds
}
