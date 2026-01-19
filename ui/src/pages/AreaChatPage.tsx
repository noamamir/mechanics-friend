import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useUserStore } from '../store/useUserStore'

type VehicleAreaId = 'engine' | 'transmission' | 'brakes' | 'steering-suspension' | 'body-interior'

interface AreaConfig {
  id: VehicleAreaId
  name: string
  intro: string
  options: string[]
}

const AREA_CONFIGS: AreaConfig[] = [
  {
    id: 'engine',
    name: 'Engine',
    intro: 'Select all symptoms that apply to help diagnose your engine issue:',
    options: [
      'No start / Won\'t crank',
      'Rough idle',
      'Misfire / Stumbling',
      'Unusual noise (knocking, ticking, whining)',
      'Oil leak',
      'Coolant leak',
      'Warning light on dash',
      'Overheating',
      'Loss of power',
      'Poor fuel economy',
      'None of the above',
    ],
  },
  {
    id: 'transmission',
    name: 'Transmission',
    intro: 'Select all symptoms that apply to help diagnose your transmission issue:',
    options: [
      'Slipping gears',
      'Delayed engagement',
      'Harsh shifting',
      'No movement / Won\'t go into gear',
      'Unusual noise',
      'Fluid leak',
      'Burning smell',
      'Check engine light',
      'None of the above',
    ],
  },
  {
    id: 'brakes',
    name: 'Brakes',
    intro: 'Select all symptoms that apply to help diagnose your brake issue:',
    options: [
      'Grinding noise',
      'Squeaking / Squealing',
      'Vibration when braking',
      'Pulling to one side',
      'Soft / Spongy pedal',
      'Hard pedal / Hard to press',
      'Brake warning light',
      'Brake fluid leak',
      'None of the above',
    ],
  },
  {
    id: 'steering-suspension',
    name: 'Steering & Suspension',
    intro: 'Select all symptoms that apply to help diagnose your steering/suspension issue:',
    options: [
      'Clunking noise',
      'Rattling / Banging',
      'Pulling to one side',
      'Wandering / Drifting',
      'Vibration',
      'Uneven tire wear',
      'Car sits lower on one side',
      'Steering wheel off-center',
      'None of the above',
    ],
  },
  {
    id: 'body-interior',
    name: 'Body & Interior',
    intro: 'Select all symptoms that apply to help diagnose your body/interior issue:',
    options: [
      'Window won\'t open/close',
      'Door lock issue',
      'Light not working',
      'Seat adjustment problem',
      'HVAC / Climate control issue',
      'Trim / Panel damage',
      'Unusual noise',
      'Electrical problem',
      'None of the above',
    ],
  },
]

type ChatSender = 'bot' | 'user'

interface ChatMessage {
  id: string
  sender: ChatSender
  text: string
}

type ServerEvent =
  | { type: 'hello'; message: string; model: string }
  | { type: 'start'; question: string }
  | { type: 'token'; token: string }
  | { type: 'done'; reason: string }
  | { type: 'error'; code: string; message: string }

export default function AreaChatPage() {
  const { isLoggedIn, car } = useUserStore()
  const { areaId } = useParams<{ areaId: VehicleAreaId }>()

  if (!isLoggedIn) return <Navigate to="/login" replace />

  const area = useMemo(
    () => AREA_CONFIGS.find((a) => a.id === areaId),
    [areaId],
  )

  const [selectedOptions, setSelectedOptions] = useState<Set<string>>(new Set())
  const [hasSubmittedInitialDiagnosis, setHasSubmittedInitialDiagnosis] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isConnecting, setIsConnecting] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [connectionError, setConnectionError] = useState<string | null>(null)

  const socketRef = useRef<WebSocket | null>(null)
  const currentBotMessageIdRef = useRef<string | null>(null)

  // Derive a simple vehicle context string to send to the backend
  const vehicleContext = useMemo(() => {
    if (!car && !area) return null
    const baseCar = car
      ? `${car.year} ${car.brand} ${car.model}${car.submodel ? ` (${car.submodel})` : ''}`
      : 'Unknown vehicle'
    const areaPart = area ? `Area: ${area.name} (${area.id})` : ''
    return `${baseCar}${areaPart ? ` – ${areaPart}` : ''}`
  }, [car, area])

  useEffect(() => {
    if (!area) return
    // Reset conversation when area changes
    setSelectedOptions(new Set())
    setHasSubmittedInitialDiagnosis(false)
    setMessages([
      {
        id: 'intro',
        sender: 'bot',
        text: area.intro,
      },
    ])
    setInput('')
  }, [area])

  // WebSocket connection setup
  useEffect(() => {
    // Avoid connecting on SSR
    if (typeof window === 'undefined') return

    const existing = socketRef.current
    if (existing && (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)) {
      return
    }

    setIsConnecting(true)
    setConnectionError(null)

    const wsEnv = (import.meta as any)?.env as { VITE_BACKEND_WS_URL?: string } | undefined
    const wsUrl =
      wsEnv?.VITE_BACKEND_WS_URL ??
      `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.hostname}:8080/ws/chat`

    const socket = new WebSocket(wsUrl)
    socketRef.current = socket

    socket.onopen = () => {
      console.log('WebSocket connected to:', wsUrl)
      setIsConnecting(false)
      setConnectionError(null)
    }

    socket.onerror = (error) => {
      console.error('WebSocket error:', error, 'URL:', wsUrl)
      setConnectionError('Could not connect to chat server.')
      setIsConnecting(false)
    }

    socket.onclose = (event) => {
      console.log('WebSocket closed:', event.code, event.reason, 'URL:', wsUrl)
      setIsStreaming(false)
      if (event.code !== 1000 && event.code !== 1001) {
        // Not a normal closure
        setConnectionError(`Connection closed unexpectedly (code: ${event.code})`)
      }
    }

    socket.onmessage = (event: MessageEvent) => {
      console.log('WebSocket message received:', event.data)
      let data: ServerEvent | null = null
      try {
        data = JSON.parse(event.data) as ServerEvent
      } catch (e) {
        console.warn('Failed to parse WebSocket message:', e, 'Raw:', event.data)
        // Non-JSON messages are ignored
        return
      }

      if (!data || typeof (data as any).type !== 'string') {
        console.warn('Invalid message format, missing type:', data)
        return
      }

      switch (data.type) {
        case 'hello': {
          const helloMsg: ChatMessage = {
            id: `hello-${Date.now()}`,
            sender: 'bot',
            text: data.message,
          }
          setMessages((prev) => {
            // Only prepend hello if we haven't already shown intro
            if (prev.find((m) => m.id.startsWith('hello-'))) return prev
            return [helloMsg, ...prev]
          })
          break
        }
        case 'start': {
          setIsStreaming(true)
          const botId = `bot-${Date.now()}`
          currentBotMessageIdRef.current = botId
          setMessages((prev) => [
            ...prev,
            {
              id: botId,
              sender: 'bot',
              text: '',
            },
          ])
          break
        }
        case 'token': {
          const botId = currentBotMessageIdRef.current
          if (!botId) return
          setMessages((prev) =>
            prev.map((m) => (m.id === botId ? { ...m, text: m.text + data.token } : m)),
          )
          break
        }
        case 'done': {
          setIsStreaming(false)
          currentBotMessageIdRef.current = null
          break
        }
        case 'error': {
          setIsStreaming(false)
          currentBotMessageIdRef.current = null
          const errorMsg: ChatMessage = {
            id: `err-${Date.now()}`,
            sender: 'bot',
            text: `Server error: ${data.message}`,
          }
          setMessages((prev) => [...prev, errorMsg])
          break
        }
        default:
          break
      }
    }

    return () => {
      socketRef.current?.close()
      socketRef.current = null
    }
  }, [area])

  if (!area) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center space-y-4">
          <p className="text-lg text-gray-700">Unknown area.</p>
          <Link
            to="/vehicle"
            className="text-primary-600 hover:text-primary-700 font-medium"
          >
            Back to Vehicle Helper
          </Link>
        </div>
      </div>
    )
  }

  const carTitle = car
    ? `${car.year} ${car.brand} ${car.model}${car.submodel ? ` (${car.submodel})` : ''}`
    : 'Your Vehicle'

  const handleOptionToggle = (option: string) => {
    setSelectedOptions((prev) => {
      const next = new Set(prev)
      if (next.has(option)) {
        next.delete(option)
      } else {
        next.add(option)
      }
      return next
    })
  }

  const handleInitialDiagnosisSubmit = () => {
    if (selectedOptions.size === 0) {
      return
    }

    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      setConnectionError('Chat is not connected. Please wait a moment and try again.')
      return
    }

    const selectedList = Array.from(selectedOptions)
    const diagnosisText = `I'm experiencing the following symptoms: ${selectedList.join(', ')}.`

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: diagnosisText,
    }

    setMessages((prev) => [...prev, userMessage])
    setHasSubmittedInitialDiagnosis(true)

    const payload: { message: string; vehicleContext?: string } = {
      message: diagnosisText,
    }
    if (vehicleContext) {
      payload.vehicleContext = vehicleContext
    }

    try {
      socketRef.current.send(JSON.stringify(payload))
    } catch (err) {
      console.error(err)
      setConnectionError('Failed to send message.')
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed) return

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      setConnectionError('Chat is not connected. Please wait a moment and try again.')
      return
    }

    const payload: { message: string; vehicleContext?: string } = {
      message: trimmed,
    }
    if (vehicleContext) {
      payload.vehicleContext = vehicleContext
    }

    try {
      socketRef.current.send(JSON.stringify(payload))
    } catch (err) {
      console.error(err)
      setConnectionError('Failed to send message.')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-8">
      <div className="mx-auto max-w-4xl bg-white rounded-2xl shadow-xl flex flex-col h-[calc(100vh-4rem)] md:h-[calc(100vh-6rem)]">
        <div className="border-b border-gray-100 px-4 py-3 md:px-6 md:py-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-400">
              {carTitle}
            </div>
            <h1 className="text-lg md:text-xl font-semibold text-gray-900">
              {area.name} Assistant
            </h1>
            <p className="text-xs md:text-sm text-gray-500">
              Select symptoms to start diagnosis, then chat with the AI.
            </p>
          </div>
          <Link
            to="/vehicle"
            className="text-xs md:text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            ← Back to areas
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6 space-y-3 bg-gray-50">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm md:text-[0.95rem] ${
                  msg.sender === 'user'
                    ? 'bg-primary-600 text-white rounded-br-sm'
                    : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {!hasSubmittedInitialDiagnosis && area && (
            <div className="space-y-3">
              <div className="text-sm font-medium text-gray-700 mb-3">
                Select all that apply:
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {area.options.map((option) => (
                  <label
                    key={option}
                    className={`flex items-center gap-2 p-3 rounded-lg border-2 cursor-pointer transition ${
                      selectedOptions.has(option)
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedOptions.has(option)}
                      onChange={() => handleOptionToggle(option)}
                      className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-800">{option}</span>
                  </label>
                ))}
              </div>
              <button
                onClick={handleInitialDiagnosisSubmit}
                disabled={selectedOptions.size === 0}
                className={`w-full mt-4 rounded-xl px-4 py-3 text-sm md:text-base font-semibold transition shadow-sm ${
                  selectedOptions.size === 0
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-primary-600 text-white hover:bg-primary-700'
                }`}
              >
                Submit Diagnosis ({selectedOptions.size} selected)
              </button>
            </div>
          )}

          {messages.length === 0 && hasSubmittedInitialDiagnosis && (
            <p className="text-sm text-gray-500">
              Starting chat…
            </p>
          )}
        </div>

        {hasSubmittedInitialDiagnosis && (
          <form
            onSubmit={onSubmit}
            className="border-t border-gray-100 px-4 py-3 md:px-6 md:py-4 bg-white"
          >
            <div className="mb-2 flex items-center justify-between text-xs text-gray-500">
              <span>Free chat mode – ask follow-up questions or describe what you've tried</span>
              <span className="flex items-center gap-2">
                {isConnecting && <span className="text-amber-500">Connecting…</span>}
                {!isConnecting && isStreaming && <span className="text-primary-600">AI is responding…</span>}
                {connectionError && (
                  <span className="text-red-500 max-w-xs truncate" title={connectionError}>
                    {connectionError}
                  </span>
                )}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Describe anything else, ask follow‑up questions, or explain what you've tried…"
              />
              <button
                type="submit"
                className="rounded-xl bg-primary-600 text-white px-4 py-2 text-sm md:text-base font-semibold hover:bg-primary-700 transition shadow-sm"
              >
                Send
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

