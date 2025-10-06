import { createFileRoute } from '@tanstack/react-router'

// Definisikan tipe respons dari removebg.one
interface RemoveBgResponseData {
  url: string
  cutoutUrl: string
  maskUrl: string
}

interface RemoveBgSuccessResponse {
  success: true
  original: string
  cutout: string
  mask: string
}

interface RemoveBgErrorResponse {
  success: false
  message: string
}

export const Route = createFileRoute('/api/remove-bg')({
  server: {
    handlers: {
      async POST({ request }) {
        try {
          // Ambil FormData dari request
          const formData = await request.formData()
          const uploadedFile = formData.get('file')

          if (!(uploadedFile instanceof File)) {
            return new Response(
              JSON.stringify({ success: false, message: 'File is required' }),
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            )
          }

          // Buat ulang FormData untuk forward ke removebg.one
          const forwardForm = new FormData()
          forwardForm.append('file', uploadedFile)

          // Kirim ke removebg.one
          const removeBgResponse = await fetch('https://removebg.one/api/predict/v2', {
            method: 'POST',
            body: forwardForm,
            headers: {
              // Tidak perlu menyetel Content-Type — browser/fetch akan set otomatis dengan boundary
              accept: 'application/json',
              Referer: 'https://removebg.one/upload',
            },
          })

          if (!removeBgResponse.ok) {
            const errorText = await removeBgResponse.text()
            console.error('Remove.bg API error:', errorText)
            throw new Error(`Remove.bg API failed: ${removeBgResponse.status}`)
          }

          const result = (await removeBgResponse.json()) as { data: RemoveBgResponseData }

          const data = result.data

          const responseBody: RemoveBgSuccessResponse = {
            success: true,
            original: data.url,
            cutout: data.cutoutUrl,
            mask: data.maskUrl,
          }

          return new Response(JSON.stringify(responseBody), {
            headers: { 'Content-Type': 'application/json' },
          })
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Unknown error'
          console.error('❌ Error:', message)

          const errorResponse: RemoveBgErrorResponse = {
            success: false,
            message,
          }

          return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          })
        }
      },
    },
  },
})