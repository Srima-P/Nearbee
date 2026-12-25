import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api, { errorText } from '../services/api'

export default function useLoad(url, params) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const key = JSON.stringify(params || {})
  const reload = useCallback(() => {
    setError('')
    return api.get(url, { params: JSON.parse(key) })
      .then((r) => setData(r.data))
      .catch((e) => setError(errorText(e)))
  }, [url, key])
  useEffect(() => { reload() }, [reload])
  return { data, error, reload }
}

export async function act(request, message, after) {
  try {
    const res = await request
    toast.success(message || res.data?.message || 'Done')
    if (after) after()
  } catch (e) {
    toast.error(errorText(e))
  }
}