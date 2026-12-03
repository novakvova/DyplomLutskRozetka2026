import { useEffect, useState } from 'react'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { api } from '../api'
import { ProviderButton } from './AuthPanel'
import { Icon } from './Icon'

// Кнопки «Продовжити через Google / Apple / пошту» з макета входу.
// Справжня кнопка Google (iframe GIS) лежить прозорим шаром над намальованою, тож вигляд — як у макеті.
export function SocialSignIn({ onGoogle, onEmail }: { onGoogle: (idToken: string) => void | Promise<void>, onEmail?: () => void }) {
  const [googleClientId, setGoogleClientId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api<{ googleClientId: string }>('/api/auth/providers')
      .then((providers) => setGoogleClientId(providers.googleClientId))
      .catch(() => setGoogleClientId(''))
  }, [])

  const google = <ProviderButton icon={<img src="/hopely/google.svg" alt="" width={20} height={20} />} onClick={googleClientId ? undefined : () => setError('Вхід через Google ще не налаштовано на сервері.')}>Продовжити через Google</ProviderButton>

  return (
    <>
      {googleClientId ? (
        <GoogleOAuthProvider clientId={googleClientId}>
          <div className="relative grid">
            {google}
            <div className="absolute inset-0 grid place-items-center overflow-hidden opacity-[0.01]">
              <GoogleLogin
                onSuccess={(response) => {
                  if (response.credential)
                    void Promise.resolve(onGoogle(response.credential)).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Вхід не вдався.'))
                }}
                onError={() => setError('Google не підтвердив вхід.')}
                text="continue_with"
                width="400"
              />
            </div>
          </div>
        </GoogleOAuthProvider>
      ) : google}
      <ProviderButton icon={<img src="/hopely/apple.svg" alt="" width={20} height={20} />} onClick={() => setError('Вхід через Apple поки недоступний — скористайтеся Google або поштою.')}>
        Продовжити через Apple
      </ProviderButton>
      {onEmail ? (
        <ProviderButton icon={<Icon name="mail" size={20} className="text-text" />} onClick={onEmail}>
          Увійти через електронну пошту
        </ProviderButton>
      ) : null}
      {error ? <p className="t-caption text-primary-dark" role="alert">{error}</p> : null}
    </>
  )
}
