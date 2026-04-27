'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Logo } from '@/components/logo'

const USE_CASES = [
  { id: 'saas', label: 'SaaS Product', icon: '&#128187;' },
  { id: 'marketplace', label: 'Marketplace', icon: '&#128722;' },
  { id: 'internal', label: 'Internal Tool', icon: '&#128736;' },
  { id: 'agency', label: 'Client Project', icon: '&#127919;' },
  { id: 'learning', label: 'Learning', icon: '&#128218;' },
  { id: 'other', label: 'Other', icon: '&#10024;' },
]

const SOURCES = [
  'Twitter / X', 'GitHub', 'YouTube', 'Blog post', 'Friend / colleague', 'Google search', 'Product Hunt', 'Other'
]

export default function OnboardingPage() {
  const [step, setStep] = useState(1)
  const [companyName, setCompanyName] = useState('')
  const [useCase, setUseCase] = useState('')
  const [source, setSource] = useState('')
  const [teamSize, setTeamSize] = useState('just-me')

  async function handleFinish() {
    // In production, save to Supabase:
    // const sb = createBrowserClient()
    // await sb.from('sk_users').update({ company_name: companyName, use_case: useCase, source, team_size: teamSize, onboarding_complete: true }).eq('id', userId)
    window.location.href = '/dashboard'
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex items-center justify-center p-4">
      <div className="glow-left" /><div className="glow-right" />

      <div className="relative z-10 w-full max-w-lg">
        <div className="text-center mb-8">
          <Logo size={44} className="mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground">Welcome to ShipKit</h1>
          <p className="text-muted-foreground text-sm mt-1">Let&apos;s get you set up. This takes 30 seconds.</p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1,2,3,4].map(s => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step > s ? 'bg-emerald-500 text-white' : step === s ? 'bg-indigo-500 text-white' : 'bg-muted text-muted-foreground'}`}>
                {step > s ? '✓' : s}
              </div>
              {s < 4 && <div className={`w-10 h-0.5 transition-all ${step > s ? 'bg-emerald-500' : 'bg-muted'}`} />}
            </div>
          ))}
        </div>

        <div className="glass-card rounded-2xl p-8">
          {/* Step 1: Company Name */}
          {step === 1 && (
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-2">What&apos;s your company called?</h2>
              <p className="text-sm text-muted-foreground mb-6">This will be your organization name.</p>
              <Input value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Acme Inc." className="h-12 text-lg mb-6" autoFocus />
              <Button onClick={() => { if (companyName.trim()) setStep(2) }} disabled={!companyName.trim()} className="w-full h-12 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold">Continue</Button>
            </div>
          )}

          {/* Step 2: Use Case */}
          {step === 2 && (
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-2">What are you building?</h2>
              <p className="text-sm text-muted-foreground mb-6">This helps us tailor your experience.</p>
              <div className="grid grid-cols-2 gap-3 mb-6">
                {USE_CASES.map(u => (
                  <button key={u.id} onClick={() => setUseCase(u.id)} className={`p-4 rounded-xl border-2 text-left transition-all ${useCase === u.id ? 'border-indigo-500 bg-indigo-500/5' : 'border-border hover:border-indigo-500/30'}`}>
                    <div className="text-2xl mb-1" dangerouslySetInnerHTML={{ __html: u.icon }} />
                    <div className="text-sm font-semibold text-foreground">{u.label}</div>
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(1)} className="flex-1">Back</Button>
                <Button onClick={() => { if (useCase) setStep(3) }} disabled={!useCase} className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white">Continue</Button>
              </div>
            </div>
          )}

          {/* Step 3: Team Size */}
          {step === 3 && (
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-2">How big is your team?</h2>
              <p className="text-sm text-muted-foreground mb-6">So we know which features to highlight.</p>
              <div className="space-y-2 mb-6">
                {[{ id: 'just-me', label: 'Just me', desc: 'Solo founder' }, { id: '2-5', label: '2-5 people', desc: 'Small team' }, { id: '6-20', label: '6-20 people', desc: 'Growing startup' }, { id: '20+', label: '20+ people', desc: 'Established company' }].map(t => (
                  <button key={t.id} onClick={() => setTeamSize(t.id)} className={`w-full p-4 rounded-xl border-2 text-left transition-all flex justify-between items-center ${teamSize === t.id ? 'border-indigo-500 bg-indigo-500/5' : 'border-border hover:border-indigo-500/30'}`}>
                    <div><div className="font-semibold text-foreground">{t.label}</div><div className="text-xs text-muted-foreground">{t.desc}</div></div>
                    {teamSize === t.id && <div className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center"><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6L5 8.5L9.5 3.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></div>}
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(2)} className="flex-1">Back</Button>
                <Button onClick={() => setStep(4)} className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white">Continue</Button>
              </div>
            </div>
          )}

          {/* Step 4: Source */}
          {step === 4 && (
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-2">How did you find us?</h2>
              <p className="text-sm text-muted-foreground mb-6">Helps us know where to focus our efforts.</p>
              <div className="flex flex-wrap gap-2 mb-6">
                {SOURCES.map(s => (
                  <button key={s} onClick={() => setSource(s)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${source === s ? 'bg-indigo-500 text-white' : 'bg-muted text-muted-foreground hover:text-foreground'}`}>{s}</button>
                ))}
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(3)} className="flex-1">Back</Button>
                <Button onClick={handleFinish} className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold">
                  Go to Dashboard &#8594;
                </Button>
              </div>
            </div>
          )}
        </div>

        <button onClick={() => { window.location.href = '/dashboard' }} className="block mx-auto mt-6 text-sm text-muted-foreground hover:text-foreground transition-colors">
          Skip for now
        </button>
      </div>
    </div>
  )
}
