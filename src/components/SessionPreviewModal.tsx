import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  LoaderCircle,
  Camera,
  Aperture,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { createPhotoboothRoom } from '../services/sessionService';

interface SessionPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PHOTO_SLOT_OPTIONS = [2, 4, 6, 8, 10, 12];

export function SessionPreviewModal({
  isOpen,
  onClose,
}: SessionPreviewModalProps) {
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [photoSlots, setPhotoSlots] = useState(4);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const handleCreateRoom = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const trimmedName = displayName.trim();

    if (!trimmedName) {
      setError('Please enter your name.');
      return;
    }

    if (trimmedName.length > 100) {
      setError('Your name must be 100 characters or fewer.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const room = await createPhotoboothRoom(
        trimmedName,
        photoSlots,
      );

      onClose();

      navigate(`/setup/${room.session_id}`, {
        state: {
          participantId: room.participant_id,
          participantRole: room.role,
          displayName: room.display_name,
          photoSlots: room.photo_slots,
        },
      });
    } catch (err) {
      console.error('Create room error:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create your room. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="session-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => !isSubmitting && onClose()}
            className="fixed inset-0 bg-charcoal/75 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, rotate: -0.5 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{
              duration: 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative z-10 my-auto w-full max-w-lg overflow-hidden border border-charcoal/15 bg-cream shadow-2xl"
          >
            {/* Top film-strip decoration */}
            <div className="flex h-5 items-center justify-between overflow-hidden bg-charcoal px-2">
              {Array.from({ length: 22 }).map((_, index) => (
                <span
                  key={index}
                  className="h-2 w-3 shrink-0 rounded-[1px] bg-cream/75"
                />
              ))}
            </div>

            <div className="relative p-6 sm:p-9">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                aria-label="Close modal"
                className="absolute right-6 top-6 inline-flex items-center justify-center border border-charcoal/20 p-2 text-charcoal-muted transition-colors hover:border-tomato hover:text-tomato disabled:cursor-not-allowed disabled:opacity-40"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              {/* Brand heading */}
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-tomato">
                <Aperture className="h-4 w-4" aria-hidden="true" />
                <span>JAÉBOOTH® · LDR EDITION</span>
              </div>

              <div className="mt-7 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-charcoal-muted">
                    Your private photo session
                  </p>

                  <h2
                    id="session-modal-title"
                    className="mt-3 font-display text-4xl uppercase leading-[0.95] tracking-tight text-charcoal sm:text-5xl"
                  >
                    Two people.
                    <br />
                    <span className="text-tomato">One little</span>
                    <br />
                    memory.
                  </h2>
                </div>

                <div className="mt-3 hidden rotate-3 border border-charcoal/15 bg-ivory p-2 pb-5 shadow-md sm:block">
                  <div className="flex aspect-[4/3] w-20 items-center justify-center bg-parchment">
                    <Camera
                      className="h-8 w-8 text-charcoal/45"
                      strokeWidth={1.2}
                    />
                  </div>
                  <p className="mt-2 text-center font-mono text-[7px] uppercase tracking-wider text-charcoal-muted">
                    Photo no. 001
                  </p>
                </div>
              </div>

              <p className="mt-5 max-w-sm text-sm leading-relaxed text-charcoal-muted">
                Make a little space for the two of you. Set up your
                photobooth, choose your photo count, and invite someone
                to capture the moment together.
              </p>

              <div className="my-7 flex items-center gap-3">
                <div className="h-px flex-1 bg-charcoal/20" />
                <Sparkles className="h-3.5 w-3.5 text-tomato" />
                <div className="h-px flex-1 bg-charcoal/20" />
              </div>

              <form onSubmit={handleCreateRoom}>
                {/* Name field */}
                <div>
                  <label
                    htmlFor="creator-name"
                    className="mb-2 block font-mono text-[10px] uppercase tracking-[0.16em] text-charcoal"
                  >
                    01 / Your name
                  </label>

                  <input
                    id="creator-name"
                    type="text"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder="What should we call you?"
                    maxLength={100}
                    required
                    autoComplete="name"
                    className="w-full border border-charcoal/20 bg-ivory px-4 py-3.5 text-sm text-charcoal outline-none transition-colors placeholder:text-stone focus:border-tomato"
                  />
                </div>

                {/* Photo count */}
                <div className="mt-7">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <label className="font-mono text-[10px] uppercase tracking-[0.16em] text-charcoal">
                      02 / Choose your prints
                    </label>

                    <span className="font-mono text-[9px] uppercase tracking-wider text-tomato">
                      50% each
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {PHOTO_SLOT_OPTIONS.map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setPhotoSlots(count)}
                        aria-pressed={photoSlots === count}
                        className={`group flex min-h-[76px] flex-col items-center justify-center border transition-all ${
                          photoSlots === count
                            ? 'border-tomato bg-tomato text-ivory shadow-[3px_3px_0px_#29251F]'
                            : 'border-charcoal/20 bg-ivory text-charcoal hover:border-tomato'
                        }`}
                      >
                        <span className="font-display text-3xl leading-none">
                          {count}
                        </span>

                        <span className="mt-2 font-mono text-[8px] uppercase tracking-wider opacity-80">
                          {count / 2} each
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 flex items-start gap-3 border border-charcoal/10 bg-ivory/70 p-3">
                    <Camera
                      className="mt-0.5 h-4 w-4 shrink-0 text-tomato"
                      aria-hidden="true"
                    />

                    <p className="text-xs leading-relaxed text-charcoal-muted">
                      You take{' '}
                      <strong className="text-charcoal">
                        {photoSlots / 2} photos
                      </strong>
                      {' '}· Your partner takes{' '}
                      <strong className="text-charcoal">
                        {photoSlots / 2} photos
                      </strong>
                      .
                    </p>
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div
                    role="alert"
                    className="mt-5 border border-red-300 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-800"
                  >
                    {error}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-7 inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-charcoal px-5 py-4 text-xs font-semibold uppercase tracking-[0.13em] text-cream transition-colors hover:bg-tomato disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                      Preparing your room...
                    </>
                  ) : (
                    <>
                      Create room & continue
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <p className="mt-5 text-center font-mono text-[9px] uppercase tracking-[0.13em] text-charcoal-muted">
                  Your studio · Your moments · Your invitation
                </p>
              </form>
            </div>

            {/* Bottom film-strip decoration */}
            <div className="flex h-5 items-center justify-between overflow-hidden bg-charcoal px-2">
              {Array.from({ length: 22 }).map((_, index) => (
                <span
                  key={index}
                  className="h-2 w-3 shrink-0 rounded-[1px] bg-cream/75"
                />
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
