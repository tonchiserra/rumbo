import type { Service } from '@/lib/data/types'
import { DRIVER_FORM_FIELDS as F } from '@/lib/validation/driver'
import { Field, TextAreaField } from './field'

export type DriverFieldValues = {
  name: string
  phone: string
  phoneIsMobile: boolean
  whatsapp: string
  bio: string
  vehicleMake: string
  vehicleModel: string
  vehicleColor: string
  vehicleSeats: string
  services: string[]
}

export const EMPTY_DRIVER_FIELDS: DriverFieldValues = {
  name: '',
  phone: '',
  phoneIsMobile: true,
  whatsapp: '',
  bio: '',
  vehicleMake: '',
  vehicleModel: '',
  vehicleColor: '',
  vehicleSeats: '',
  services: [],
}

/**
 * The driver's data fields, named after DRIVER_FORM_FIELDS (what readDriverForm reads).
 * Used by /registro and /panel/perfil; plan 4 builds its "add driver" form with the same names.
 */
export function DriverFields({
  services,
  values,
  errors = {},
}: {
  services: Service[]
  values: DriverFieldValues
  errors?: Record<string, string>
}) {
  return (
    <div className="flex flex-col gap-4">
      <Field
        label="Nombre y apellido"
        name={F.name}
        defaultValue={values.name}
        autoComplete="name"
        required
        maxLength={80}
        error={errors[F.name]}
      />
      <Field
        label="Teléfono"
        name={F.phone}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        defaultValue={values.phone}
        required
        hint="Con la característica, por ejemplo 3476 15 123456."
        error={errors[F.phone]}
      />
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name={F.phoneIsMobile} defaultChecked={values.phoneIsMobile} className="size-5" />
        ¿Es celular?
      </label>
      <Field
        label="WhatsApp (opcional)"
        name={F.whatsapp}
        type="tel"
        inputMode="tel"
        defaultValue={values.whatsapp}
        hint="Solo si es otro número. Si lo dejás vacío, usamos el teléfono."
        error={errors[F.whatsapp]}
      />
      <TextAreaField
        label="Presentación (opcional)"
        name={F.bio}
        defaultValue={values.bio}
        maxLength={500}
        rows={3}
        hint="Hasta 500 caracteres."
        error={errors[F.bio]}
      />

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-semibold">Vehículo</legend>
        <Field label="Marca" name={F.vehicleMake} defaultValue={values.vehicleMake} maxLength={40} error={errors[F.vehicleMake]} />
        <Field label="Modelo" name={F.vehicleModel} defaultValue={values.vehicleModel} maxLength={40} error={errors[F.vehicleModel]} />
        <Field label="Color" name={F.vehicleColor} defaultValue={values.vehicleColor} maxLength={30} error={errors[F.vehicleColor]} />
        <Field
          label="Lugares para pasajeros"
          name={F.vehicleSeats}
          type="number"
          inputMode="numeric"
          min={1}
          max={20}
          defaultValue={values.vehicleSeats}
          error={errors[F.vehicleSeats]}
        />
      </fieldset>

      <fieldset aria-describedby={errors[F.services] ? 'services-error' : undefined}>
        <legend className="mb-2 font-semibold">Servicios</legend>
        <ul className="flex flex-col">
          {services.map((service) => (
            <li key={service.slug}>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  name={F.services}
                  value={service.slug}
                  defaultChecked={values.services.includes(service.slug)}
                  className="size-5"
                />
                {service.name}
              </label>
            </li>
          ))}
        </ul>
        {errors[F.services] ? (
          <p id="services-error" className="text-sm font-medium text-red-700 dark:text-red-400">
            {errors[F.services]}
          </p>
        ) : null}
      </fieldset>
    </div>
  )
}
