import Photo from './Photo'
import { IMG } from '../../utils/photos'

export default function AuthShell({ children }) {
  return (
    <div className="grid min-h-[calc(100vh-140px)] lg:grid-cols-2">
      <Photo srcs={[IMG.auth]} className="hidden lg:block">
        <div className="absolute inset-0 bg-charcoal/60" />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <h2 className="text-4xl font-extrabold leading-tight">Find Nearby.<br />Choose Better.</h2>
          <p className="mt-2 text-slate-200">Discover trusted local businesses across Tamil Nadu.</p>
        </div>
      </Photo>
      <div className="flex items-center justify-center px-5 py-12">{children}</div>
    </div>
  )
}