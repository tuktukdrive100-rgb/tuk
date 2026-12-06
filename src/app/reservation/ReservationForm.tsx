"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import BookingModal from "../components/BookingModal";
import { addDoc, collection, doc, getDoc, getDocs, Timestamp } from "firebase/firestore";
import { db } from "../../config/firebase";
import "react-phone-input-2/lib/style.css";
import { FaWhatsapp } from "react-icons/fa";
import dynamic from "next/dynamic";
const PhoneInput = dynamic(() => import("react-phone-input-2"), { ssr: false });

type Location = {
  name: string;
  price: number;
  status: string;
};

type Vehicle = {
  id: string;
  name: string;
  isActive: boolean;
  deactivateUntil?: Timestamp | Date | null | string;
};

type Extras = {
  [key: string]: number;
};

type BookingFormValues = {
  name: string;
  email: string;
  whatsapp: string;
  pickup: string;
  pickupPrice?: number;
  returnLoc: string;
  returnPrice?: number;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  tukCount: number;
  licenseCount: number;
  extras: Extras;
  licenseName: string;
  licenseAddress: string;
  licenseCountry: string;
  postalCode: string;
  licenseNumber: string;
  passportNumber: string;
  idpFiles: File[];
  passportFiles: File[];
  selfieWithLicense: File[];
  isBooked: boolean;
  hasIDP: string;
  selectedVehicleId: string;
  selectedVehicleName: string;
};

const vehicleIconMap: Record<string, string> = {
  regularTukTuk: "/tukIcon/regular.png",
  eTukTuk: "/tukIcon/etuk.png",
  cambioTukTuks: "/tukIcon/cab.png",
  scooterBikes: "/tukIcon/bike.png",
};

function VehicleDropdown({
  vehicleOptions,
  formValues,
  setFormValues,
}: {
  vehicleOptions: Vehicle[];
  formValues: BookingFormValues;
  setFormValues: React.Dispatch<React.SetStateAction<BookingFormValues>>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (vehicle: Vehicle) => {
    setFormValues((prev) => ({
      ...prev,
      selectedVehicleId: vehicle.id,
      selectedVehicleName: vehicle.name,
    }));
    setIsOpen(false);
  };

  const selectedVehicle = vehicleOptions.find((v) => v.id === formValues.selectedVehicleId);

  return (
    <div className="relative">
      <label className="text-xs font-medium text-gray-700">Select Vehicle Type</label>
      <div ref={dropdownRef}>
        <div
          className={`w-full bg-white border border-gray-300 p-2 rounded-md text-sm flex items-center justify-between cursor-pointer ${
            !formValues.selectedVehicleId ? "text-gray-400" : "text-gray-900"
          }`}
          onClick={() => setIsOpen(!isOpen)}
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="vehicle-dropdown"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setIsOpen(!isOpen);
            }
          }}
        >
          <div className="flex items-center gap-2">
            {selectedVehicle ? (
              <>
                <Image
                  src={vehicleIconMap[selectedVehicle.id] || "/tukicon/regular.png"}
                  alt={`${selectedVehicle.name} icon`}
                  width={25}
                  height={25}
                  className="object-contain"
                />
                <span>{selectedVehicle.name}</span>
              </>
            ) : (
              "Select a Vehicle"
            )}
          </div>
          <svg
            className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        {isOpen && (
          <ul
            id="vehicle-dropdown"
            className="absolute z-10 w-full bg-white border border-gray-300 rounded-md mt-1 max-h-60 overflow-auto text-sm text-gray-900 shadow-lg"
            role="listbox"
          >
            {vehicleOptions.map((vehicle) => (
              <li
                key={vehicle.id}
                className={`flex items-center gap-2 p-2 cursor-pointer hover:bg-orange-50 transition ${
                  formValues.selectedVehicleId === vehicle.id ? "bg-orange-100" : ""
                }`}
                onClick={() => handleSelect(vehicle)}
                role="option"
                aria-selected={formValues.selectedVehicleId === vehicle.id}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") handleSelect(vehicle);
                }}
              >
                <Image
                  src={vehicleIconMap[vehicle.id] || "/tukicon/default.png"}
                  alt={`${vehicle.name} icon`}
                  width={25}
                  height={25}
                  className="object-contain"
                />
                <span>{vehicle.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <input type="hidden" name="selectedVehicleId" value={formValues.selectedVehicleId} required />
    </div>
  );
}

export default function ReservationForm() {
  const [submitted, setSubmitted] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [step, setStep] = useState(0);
  const [docId, setDocId] = useState<string | null>(null);
  const [dateError, setDateError] = useState("");
  const [locationOptions, setLocationOptions] = useState<Location[]>([]);
  const [vehicleOptions, setVehicleOptions] = useState<Vehicle[]>([]);
  const [showUnavailablePopup, setShowUnavailablePopup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unavailableDate, setUnavailableDate] = useState<Date | null>(null);

  const extrasList = [
    "Train Transfer",
    "Local License",
    "Full-Time Driver",
    "Surf-Board Rack",
    "Bluetooth Speakers",
    "Cooler Box",
    "Baby Seat",
  ];

  const [formValues, setFormValues] = useState<BookingFormValues>({
    name: "",
    email: "",
    whatsapp: "",
    pickup: "",
    pickupPrice: 0,
    returnLoc: "",
    returnPrice: 0,
    pickupDate: "",
    pickupTime: "10:00",
    returnDate: "",
    returnTime: "10:00",
    tukCount: 1,
    licenseCount: 1,
    extras: extrasList.reduce((acc, key) => {
      acc[key] = 0;
      return acc;
    }, {} as Extras),
    licenseName: "",
    licenseAddress: "",
    licenseCountry: "",
    postalCode: "",
    licenseNumber: "",
    passportNumber: "",
    idpFiles: [],
    passportFiles: [],
    selfieWithLicense: [],
    isBooked: false,
    hasIDP: "",
    selectedVehicleId: "",
    selectedVehicleName: "",
  });

  const inputClass =
    "w-full bg-white border border-gray-300 p-2 rounded-md text-sm placeholder-gray-400 text-gray-900";

  const SENTINEL_UNTIL = new Date("3000-01-01T00:00:00Z");
  const isSentinel = (d: Date | null) => !!d && d.getTime() === SENTINEL_UNTIL.getTime();
  const formatUntil = (d: Date | null) =>
    d
      ? new Intl.DateTimeFormat(undefined, { year: "numeric", month: "long", day: "numeric" }).format(d)
      : "";

  useEffect(() => {
    const fetchVehicles = async () => {
      const snapshot = await getDocs(collection(db, "vehicleStatus"));
      const data: Vehicle[] = snapshot.docs
        .map((doc) => {
          const vehicleData = doc.data() as Omit<Vehicle, "id">;
          return { id: doc.id, ...vehicleData } as Vehicle;
        })
        .filter((vehicle) => {
          if (!vehicle.isActive) return false;
          if (vehicle.id === "regularTukTuk") return true;
          const deactivateDate =
            vehicle.deactivateUntil instanceof Timestamp
              ? vehicle.deactivateUntil.toDate()
              : typeof vehicle.deactivateUntil === "string" && vehicle.deactivateUntil.trim()
              ? new Date(vehicle.deactivateUntil)
              : null;
          return !deactivateDate || deactivateDate > new Date();
        })
        .sort((a, b) => a.name.localeCompare(b.name));
      setVehicleOptions(data);

      if (data.length > 0 && !formValues.selectedVehicleId) {
        const defaultVehicle = data.find((v) => v.id === "regularTukTuk") || data[0];
        setFormValues((prev) => ({
          ...prev,
          selectedVehicleId: defaultVehicle.id,
          selectedVehicleName: defaultVehicle.name,
        }));
      }
    };
    fetchVehicles();
  }, [formValues.selectedVehicleId]);

  useEffect(() => {
    const fetchDeactivateDate = async () => {
      try {
        const ref = doc(db, "vehicleStatus", "regularTukTuk");
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          setUnavailableDate(SENTINEL_UNTIL);
          return;
        }
        const data = snap.data() as { deactivateUntil?: Timestamp | null | string };
        if (data?.deactivateUntil instanceof Timestamp) {
          setUnavailableDate(data.deactivateUntil.toDate());
          return;
        }
        if (typeof data?.deactivateUntil === "string" && data.deactivateUntil.trim()) {
          setUnavailableDate(new Date(data.deactivateUntil));
          return;
        }
        setUnavailableDate(SENTINEL_UNTIL);
      } catch (e) {
        console.error("Failed to fetch vehicleStatus for regularTukTuk:", e);
        setUnavailableDate(SENTINEL_UNTIL);
      }
    };
    fetchDeactivateDate();
  }, []);

  useEffect(() => {
    const fetchLocations = async () => {
      const snapshot = await getDocs(collection(db, "locations"));
      const data: Location[] = snapshot.docs
        .map((doc) => doc.data() as Location)
        .filter((loc) => loc.status !== "inactive")
        .sort((a, b) =>
          a.name.trim().localeCompare(b.name.trim(), undefined, { sensitivity: "base", numeric: true })
        );
      setLocationOptions(data);
    };
    fetchLocations();
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      const pickupDateTime = new Date(`${formValues.pickupDate}T${formValues.pickupTime}`);
      const returnDateTime = new Date(`${formValues.returnDate}T${formValues.returnTime}`);

      if (pickupDateTime >= returnDateTime) {
        setDateError("Return date & time must be after pickup date & time.");
        return;
      }

      let isDateValid = true;
      let selectedVehicleDeactivateUntil: Date | null = null;
      let selectedVehicleIsActive = true;

      const selectedVehicle = vehicleOptions.find((v) => v.id === formValues.selectedVehicleId);

      if (selectedVehicle) {
        selectedVehicleIsActive = selectedVehicle.isActive;
        if (selectedVehicle.deactivateUntil instanceof Timestamp) {
          selectedVehicleDeactivateUntil = selectedVehicle.deactivateUntil.toDate();
        } else if (
          typeof selectedVehicle.deactivateUntil === "string" &&
          selectedVehicle.deactivateUntil.trim()
        ) {
          selectedVehicleDeactivateUntil = new Date(selectedVehicle.deactivateUntil);
        }
      } else {
        console.error("Selected vehicle not found in options!");
        setDateError("Please select a valid vehicle.");
        setLoading(false);
        return;
      }

      if (!selectedVehicleIsActive) {
        setShowUnavailablePopup(true);
        isDateValid = false;
      }

      if (isDateValid && selectedVehicleDeactivateUntil && pickupDateTime < selectedVehicleDeactivateUntil) {
        setShowUnavailablePopup(true);
        isDateValid = false;
      }

      setDateError("");
      setLoading(true);

      try {
        const bookingData = {
          ...formValues,
          idpFiles: formValues.idpFiles.map((file) => file.name),
          passportFiles: formValues.passportFiles.map((file) => file.name),
          selfieWithLicense: formValues.selfieWithLicense.map((file) => file.name),
          createdAt: new Date(),
        };

        const docRef = await addDoc(collection(db, "bookings"), bookingData);

        setDocId(docRef.id);
        if (isDateValid) {
          setShowModal(true);
          setStep(0);
        }
        setSubmitted(true);
      } catch (err) {
        console.error("Error saving booking:", err);
      } finally {
        setLoading(false);
      }
    },
    [formValues, vehicleOptions]
  );

  useEffect(() => {
    document.body.style.overflow = showModal ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [showModal]);

  const timeOptions = Array.from({ length: 8 }, (_, i) => {
    const hour = i + 10;
    const value = hour.toString().padStart(2, "0") + ":00";
    return (
      <option key={value} value={value}>
        {value}
      </option>
    );
  });

  return (
    <section className="bg-gray-50 py-12 px-4 sm:px-6">
      <div className="max-w-xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-slate-800">Reserve Your Tuk-Tuk</h1>
          <p className="text-slate-600 mt-2">
            Fill in your trip details below to start your booking. You&apos;ll confirm extras and payment
            in the next steps.
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-md">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-700">Full Name</label>
              <input
                type="text"
                placeholder="Your name"
                className={inputClass}
                value={formValues.name}
                onChange={(e) => setFormValues((prev) => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700">Email Address</label>
              <input
                type="email"
                placeholder="your@email.com"
                className={inputClass}
                value={formValues.email}
                onChange={(e) => setFormValues((prev) => ({ ...prev, email: e.target.value }))}
                required
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700">WhatsApp Number</label>
              <PhoneInput
                country={"lk"}
                value={formValues.whatsapp}
                onChange={(phone) => setFormValues((prev) => ({ ...prev, whatsapp: phone }))}
                inputClass="!w-full !bg-white !border !border-gray-300 !pl-16 !pr-2 !py-2 !rounded-md !text-sm !text-gray-900"
                containerClass="!w-full !relative"
                buttonClass="!bg-gray-50 !border-r !border-gray-300 !rounded-l-md !px-2"
                dropdownStyle={{ color: "#000" }}
                enableSearch
                placeholder="+94 XXX XX XXXX XXXX XXXX"
                inputProps={{ required: true }}
              />
            </div>

            <VehicleDropdown vehicleOptions={vehicleOptions} formValues={formValues} setFormValues={setFormValues} />

            <div>
              <label className="text-xs font-medium text-gray-700">Pick-Up Location</label>
              <select
                value={formValues.pickup}
                onChange={(e) => {
                  const selected = locationOptions.find((loc) => loc.name === e.target.value);
                  setFormValues((prev) => ({
                    ...prev,
                    pickup: selected?.name || "",
                    pickupPrice: selected?.price || 0,
                  }));
                }}
                required
                className={inputClass}
              >
                <option value="">Select Pick-Up Location</option>
                {locationOptions.map((loc) => (
                  <option key={loc.name} value={loc.name}>
                    {loc.name} ({loc.price === 0 ? "Free" : `$${loc.price}`})
                  </option>
                ))}
              </select>
            </div>

            <label className="text-xs font-medium text-gray-700">Pick-Up Date and Time</label>
            <div className="flex gap-2">
              <input
                type="date"
                className={`${inputClass} flex-1`}
                value={formValues.pickupDate}
                onChange={(e) => setFormValues((prev) => ({ ...prev, pickupDate: e.target.value }))}
                required
              />
              <select
                className={`${inputClass} flex-1`}
                value={formValues.pickupTime}
                onChange={(e) => setFormValues((prev) => ({ ...prev, pickupTime: e.target.value }))}
                required
              >
                {timeOptions}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700">Return Location</label>
              <select
                className={inputClass}
                value={formValues.returnLoc}
                onChange={(e) => {
                  const selected = locationOptions.find((loc) => loc.name === e.target.value);
                  setFormValues((prev) => ({
                    ...prev,
                    returnLoc: selected?.name || "",
                    returnPrice: selected?.price || 0,
                  }));
                }}
                required
              >
                <option value="">Select Return Location</option>
                {locationOptions.map((loc) => (
                  <option key={loc.name} value={loc.name}>
                    {loc.name} ({loc.price === 0 ? "Free" : `$${loc.price}`})
                  </option>
                ))}
              </select>
            </div>

            <label className="text-xs font-medium text-gray-700">Return Date and Time</label>
            <div className="flex gap-2">
              <input
                type="date"
                className={`${inputClass} flex-1`}
                value={formValues.returnDate}
                onChange={(e) => setFormValues((prev) => ({ ...prev, returnDate: e.target.value }))}
                required
              />
              <select
                className={`${inputClass} flex-1`}
                value={formValues.returnTime}
                onChange={(e) => setFormValues((prev) => ({ ...prev, returnTime: e.target.value }))}
                required
              >
                {timeOptions}
              </select>
            </div>

            {dateError && <p className="text-red-600 text-xs font-medium text-center">{dateError}</p>}

            <button
              type="submit"
              disabled={loading}
              className={`w-full font-semibold text-sm py-2 rounded-lg shadow transition-colors duration-300 ${
                loading ? "bg-gray-400 text-white cursor-not-allowed" : "text-white hover:opacity-90"
              }`}
              style={{
                backgroundImage: !loading ? "linear-gradient(to right, #fbbf24, #f97316)" : undefined,
                color: "#fff",
              }}
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  Booking...
                </div>
              ) : (
                "Continue Booking"
              )}
            </button>
          </form>

          {submitted && (
            <p className="mt-2 text-green-600 text-xs text-center font-medium">Booking submitted successfully!</p>
          )}
        </div>
      </div>

      {showModal && docId && (
        <BookingModal
          formValues={formValues}
          setFormValues={setFormValues}
          step={step}
          setStep={setStep}
          closeModal={() => setShowModal(false)}
          docId={docId}
          locationOptions={locationOptions}
          vehicleOptions={vehicleOptions}
          skipCredentials
        />
      )}

      {showUnavailablePopup && (
        <div className="fixed inset-0 bg-gray-800/80 z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-lg text-center max-w-md w-full mx-4">
            <h2 className="text-xl font-bold text-black mb-4">Vehicles Currently Unavailable 🚗❌</h2>
            <p className="mb-4 text-black">
              Oops! 😞 Vehicles are not available{" "}
              {isSentinel(unavailableDate) ? (
                <>until <strong>further notice</strong>.</>
              ) : (
                <>until <strong>{formatUntil(unavailableDate)}</strong>.</>
              )}{" "}
              Your booking request has been saved 🎉, and we&apos;ll notify you when availability changes 📅.
            </p>
            <p className="mb-4 text-black">Need help? Contact us for manual checks or assistance! 🤝</p>
            <a
              href="https://wa.me/94770063780"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 mb-4 rounded-lg flex items-center justify-center gap-2 font-semibold text-white"
              style={{ background: "linear-gradient(to right, #42c90c, #225c0b)" }}
            >
              <FaWhatsapp className="mr-2" /> Chat on WhatsApp (+94 77 006 3780) 💬
            </a>
            <button
              className="w-full py-3 px-4 rounded-lg flex items-center justify-center gap-2 font-semibold text-white"
              style={{ background: "linear-gradient(to right, #fbbf24, #f97316)" }}
              onClick={() => setShowUnavailablePopup(false)}
            >
              Close 🙅‍♂️
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
