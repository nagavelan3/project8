import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  MapPin, Calendar, Briefcase, DollarSign, HelpCircle, 
  FileText, Plane, ChevronDown, AlertCircle, Sparkles 
} from 'lucide-react';
import { createRequest } from '../api/requestsApi';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';

const POPULAR_CITIES = [
  'Paris', 'Tokyo', 'New York', 'London', 'Bali', 'Dubai', 'Singapore', 'Bangkok',
  'Rome', 'Barcelona', 'Sydney', 'Amsterdam', 'Istanbul', 'Prague', 'Kyoto',
  'Maldives', 'Santorini', 'Cape Town', 'Machu Picchu', 'Queenstown', 'Ooty'
];

/**
 * Robust date parser supporting YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, and ISO strings.
 */
function parseDateParts(str) {
  if (!str) return new Date();
  if (str instanceof Date && !isNaN(str.getTime())) return str;
  if (typeof str !== 'string') return new Date();

  const trimmed = str.trim();
  if (trimmed.includes('-')) {
    const parts = trimmed.split('-').map(p => p.trim());
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        // YYYY-MM-DD
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (!isNaN(d.getTime())) return d;
      } else if (parts[2].length === 4) {
        // DD-MM-YYYY
        const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        if (!isNaN(d.getTime())) return d;
      }
    }
  } else if (trimmed.includes('/')) {
    const parts = trimmed.split('/').map(p => p.trim());
    if (parts.length === 3) {
      if (parts[2].length === 4) {
        // DD/MM/YYYY
        const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        if (!isNaN(d.getTime())) return d;
      } else if (parts[0].length === 4) {
        // YYYY/MM/DD
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (!isNaN(d.getTime())) return d;
      }
    }
  }

  const d = new Date(trimmed);
  return isNaN(d.getTime()) ? new Date() : d;
}

/**
 * Normalizes any date string to standard YYYY-MM-DD format.
 */
function normalizeDateToISO(str) {
  const d = parseDateParts(str);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Validate Travel Date against today's date.
 * - If earlier than today: "Travel Date cannot be in the past."
 * - If more than 12 months from today: "Travel Date must be within the next 12 months."
 */
function validateTravelDate(dateStr) {
  if (!dateStr) return 'Travel Date is required.';

  const selectedDate = parseDateParts(dateStr);
  selectedDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const maxDate = new Date(today);
  maxDate.setFullYear(maxDate.getFullYear() + 1);

  if (selectedDate < today) {
    return 'Travel Date cannot be in the past.';
  }
  if (selectedDate > maxDate) {
    return 'Travel Date must be within the next 12 months.';
  }
  return '';
}

function FormField({ label, error, required, children, icon: Icon, description }) {
  return (
    <div className="fade-in space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-gray-800">
          {Icon && <Icon className="inline w-4 h-4 mr-1.5 text-indigo-500" />}
          {label} {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
        {description && <span className="text-xs text-gray-400">{description}</span>}
      </div>
      {children}
      {error && (
        <p className="text-xs text-rose-600 font-medium flex items-center gap-1.5 mt-1 bg-rose-50 px-2.5 py-1.5 rounded-md border border-rose-200">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 text-rose-500" />
          {error}
        </p>
      )}
    </div>
  );
}

export default function CreateRequestPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useApp();

  // Dynamic form state
  const [destinationCity, setDestinationCity] = useState('');
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Hidden until destinationCity is non-empty
  const [travelDate, setTravelDate] = useState('');
  const [tripType, setTripType] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [specialNeeds, setSpecialNeeds] = useState(''); // 'Yes' | 'No' | ''
  const [notes, setNotes] = useState('');

  // Validation errors
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Dynamic rule: Is Destination City entered?
  const isCityEntered = destinationCity.trim().length > 0;

  const handleCityInput = (val) => {
    setDestinationCity(val);
    setErrors((prev) => ({ ...prev, destinationCity: val.trim() ? '' : 'Destination City is required.' }));

    if (val.trim().length >= 1) {
      const filtered = POPULAR_CITIES.filter((c) =>
        c.toLowerCase().includes(val.trim().toLowerCase())
      );
      setCitySuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setShowSuggestions(false);
      // If city is emptied, clear remaining fields to reset state per rule
      setTravelDate('');
      setTripType('');
      setBudgetRange('');
      setSpecialNeeds('');
      setNotes('');
      setErrors({});
    }
  };

  const handleSelectCity = (city) => {
    setDestinationCity(city);
    setShowSuggestions(false);
    setErrors((prev) => ({ ...prev, destinationCity: '' }));
  };

  const handleDateChange = (val) => {
    setTravelDate(val);
    const dateErr = validateTravelDate(val);
    setErrors((prev) => ({ ...prev, travelDate: dateErr }));
  };

  const handleTripTypeChange = (val) => {
    setTripType(val);
    setErrors((prev) => ({ ...prev, tripType: val ? '' : 'Trip Type is required.' }));
  };

  const handleBudgetChange = (val) => {
    setBudgetRange(val);
    setErrors((prev) => ({ ...prev, budgetRange: val ? '' : 'Budget Range is required.' }));
  };

  const handleSpecialNeedsToggle = (choice) => {
    setSpecialNeeds(choice);
    setErrors((prev) => {
      const copy = { ...prev, specialNeeds: '' };
      if (choice === 'No') {
        delete copy.notes;
      }
      return copy;
    });
    if (choice === 'No') {
      setNotes('');
    }
  };

  const validateAll = () => {
    const errs = {};
    if (!destinationCity.trim()) errs.destinationCity = 'Destination City is required.';
    
    const dateErr = validateTravelDate(travelDate);
    if (dateErr) errs.travelDate = dateErr;

    if (!tripType) errs.tripType = 'Trip Type is required.';
    if (!budgetRange) errs.budgetRange = 'Budget Range is required.';
    if (!specialNeeds) errs.specialNeeds = 'Please specify if you have special needs (Yes or No).';
    if (specialNeeds === 'Yes' && !notes.trim()) {
      errs.notes = 'Notes are mandatory when Special Needs is set to Yes.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAll()) {
      addToast('Please resolve all validation errors before submitting.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const formattedDate = normalizeDateToISO(travelDate);
      const payload = {
        destinationCity: destinationCity.trim(),
        travelDate: formattedDate,
        tripType,
        budgetRange,
        specialNeeds: specialNeeds || 'No',
        notes: specialNeeds === 'Yes' ? notes.trim() : '',
        requesterId: user?.id || 'user1',
      };

      const res = await createRequest(payload);
      if (res.data?.success) {
        addToast('Travel recommendation request created successfully!', 'success');
        navigate(`/requests/${res.data.data.id}`);
      } else {
        addToast(res.data?.message || 'Submission failed.', 'error');
      }
    } catch (err) {
      console.error('Submission error:', err);
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        'Server error occurred. Please ensure backend is running.';
      addToast(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const hasErrors = Object.values(errors).some(Boolean);

  return (
    <div className="max-w-2xl mx-auto py-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-600 px-8 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/15 backdrop-blur-md rounded-xl">
              <Plane className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full text-indigo-100">
                Service Request Form
              </span>
              <h2 className="text-xl font-extrabold text-white mt-1">Weather-Based Travel Recommendation</h2>
              <p className="text-indigo-100 text-xs mt-0.5">
                Intelligent destination climate analysis, approval routing, and task fulfillment
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {/* ─── Field 1: Destination City (ALWAYS VISIBLE) ─── */}
          <FormField
            label="Destination City"
            required
            error={errors.destinationCity}
            icon={MapPin}
            description="Type a destination city name"
          >
            <div className="relative">
              <input
                type="text"
                value={destinationCity}
                onChange={(e) => handleCityInput(e.target.value)}
                onFocus={() => destinationCity.trim() && setCitySuggestions(POPULAR_CITIES.filter(c => c.toLowerCase().includes(destinationCity.toLowerCase())))}
                placeholder="e.g. Paris, Tokyo, Bali, Ooty, New York..."
                className={`w-full px-4 py-2.5 border rounded-xl text-sm outline-none transition-all focus:ring-2 focus:ring-indigo-500 ${
                  errors.destinationCity ? 'border-rose-400 bg-rose-50/20' : 'border-gray-300 bg-white'
                }`}
                autoComplete="off"
              />
              {showSuggestions && (
                <ul className="absolute z-30 w-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-gray-100">
                  {citySuggestions.map((c) => (
                    <li
                      key={c}
                      onMouseDown={() => handleSelectCity(c)}
                      className="px-4 py-2.5 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer flex items-center justify-between"
                    >
                      <span className="font-medium flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-indigo-400" /> {c}
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">Suggested</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {!isCityEntered && (
              <p className="text-xs text-gray-400 italic mt-1.5">
                ℹ️ Enter a destination city above to reveal the travel schedule and trip preference fields.
              </p>
            )}
          </FormField>

          {/* ─── DYNAMIC FORM RULE: Remaining fields ONLY visible when Destination City is entered ─── */}
          {isCityEntered && (
            <div className="space-y-6 pt-2 border-t border-gray-100 fade-in">
              {/* Field 2: Travel Date */}
              <FormField
                label="Travel Date"
                required
                error={errors.travelDate}
                icon={Calendar}
                description="Must be today or within next 12 months"
              >
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className={`w-full px-4 py-2.5 border rounded-xl text-sm outline-none transition-all focus:ring-2 focus:ring-indigo-500 ${
                    errors.travelDate ? 'border-rose-400 bg-rose-50/20' : 'border-gray-300 bg-white'
                  }`}
                />
              </FormField>

              {/* Field 3: Trip Type */}
              <FormField
                label="Trip Type"
                required
                error={errors.tripType}
                icon={Briefcase}
                description="Determines group routing post-approval"
              >
                <div className="relative">
                  <select
                    value={tripType}
                    onChange={(e) => handleTripTypeChange(e.target.value)}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm outline-none appearance-none transition-all focus:ring-2 focus:ring-indigo-500 ${
                      errors.tripType ? 'border-rose-400 bg-rose-50/20' : 'border-gray-300 bg-white'
                    } ${!tripType ? 'text-gray-400' : 'text-gray-900 font-medium'}`}
                  >
                    <option value="" disabled>Select Trip Type</option>
                    <option value="Vacation">🏖️ Vacation (Routes to: Leisure Travel Team)</option>
                    <option value="Business">💼 Business (Routes to: Corporate Travel Desk)</option>
                    <option value="Adventure">🧗 Adventure (Routes to: Adventure Travel Support)</option>
                  </select>
                  <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </FormField>

              {/* Field 4: Budget Range */}
              <FormField
                label="Budget Range"
                required
                error={errors.budgetRange}
                icon={DollarSign}
                description="High budget automatically triggers Manager Approval"
              >
                <div className="relative">
                  <select
                    value={budgetRange}
                    onChange={(e) => handleBudgetChange(e.target.value)}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm outline-none appearance-none transition-all focus:ring-2 focus:ring-indigo-500 ${
                      errors.budgetRange ? 'border-rose-400 bg-rose-50/20' : 'border-gray-300 bg-white'
                    } ${!budgetRange ? 'text-gray-400' : 'text-gray-900 font-medium'}`}
                  >
                    <option value="" disabled>Select Budget Range</option>
                    <option value="Low">💚 Low — Skips manager approval</option>
                    <option value="Medium">💛 Medium — Skips manager approval</option>
                    <option value="High">❤️ High — Requires Manager Approval (SLA Pauses)</option>
                  </select>
                  <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
                {budgetRange === 'High' && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 flex items-start gap-2 mt-2">
                    <span className="text-base">⚠️</span>
                    <div>
                      <p className="font-semibold text-amber-900">Manager Approval Required</p>
                      <p className="mt-0.5">
                        High budget requests automatically pause the SLA timer and forward to Manager Bob for approval.
                      </p>
                    </div>
                  </div>
                )}
              </FormField>

              {/* Field 5: Special Needs? (Yes/No toggle) */}
              <FormField
                label="Special Needs?"
                required
                error={errors.specialNeeds}
                icon={HelpCircle}
                description="Accessibility, dietary, or assistance requirements"
              >
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleSpecialNeedsToggle('Yes')}
                    className={`py-2.5 px-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      specialNeeds === 'Yes'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <span>✅ Yes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSpecialNeedsToggle('No')}
                    className={`py-2.5 px-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      specialNeeds === 'No'
                        ? 'bg-slate-700 text-white border-slate-700 shadow-sm'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <span>❌ No</span>
                  </button>
                </div>
              </FormField>

              {/* ─── DYNAMIC FORM RULE: If Special Needs is Yes, dynamically display Notes textarea ─── */}
              {specialNeeds === 'Yes' && (
                <FormField
                  label="Special Needs Notes"
                  required
                  error={errors.notes}
                  icon={FileText}
                  description="Describe specific assistance, wheelchair access, dietary needs, etc."
                >
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => {
                      setNotes(e.target.value);
                      setErrors((prev) => ({ ...prev, notes: e.target.value.trim() ? '' : 'Notes are mandatory when Special Needs is Yes.' }));
                    }}
                    placeholder="Enter details of your special requirements..."
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm outline-none resize-none transition-all focus:ring-2 focus:ring-indigo-500 ${
                      errors.notes ? 'border-rose-400 bg-rose-50/20' : 'border-gray-300 bg-white'
                    }`}
                  />
                </FormField>
              )}

              {/* Live Submission Summary Preview */}
              {destinationCity && travelDate && tripType && budgetRange && specialNeeds && (
                <div className="bg-indigo-50/80 border border-indigo-100 rounded-xl p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-indigo-900 font-bold mb-2">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Workflow Routing Preview
                    </span>
                    <span className="text-[10px] font-mono bg-indigo-200/60 px-2 py-0.5 rounded text-indigo-800">
                      Single Weather API Call
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-indigo-800">
                    <div><strong>Destination:</strong> {destinationCity}</div>
                    <div><strong>Travel Date:</strong> {new Date(parseDateParts(travelDate)).toLocaleDateString()}</div>
                    <div><strong>Trip Type:</strong> {tripType}</div>
                    <div>
                      <strong>Approval:</strong>{' '}
                      {budgetRange === 'High' ? (
                        <span className="text-amber-700 font-semibold">Manager Required (SLA Paused)</span>
                      ) : (
                        <span className="text-emerald-700 font-semibold">Auto-Approved (SLA Starts)</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || hasErrors}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 px-6 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm hover:shadow-lg active:scale-[0.99]"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Querying Weather Service &amp; Initializing Workflow...
                  </>
                ) : (
                  <>
                    <Plane className="w-4 h-4" />
                    Submit Weather Travel Recommendation Request
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
