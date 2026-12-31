import type { UNITS } from "@core/constants"

export type DocumentUnits = keyof typeof UNITS

export type DocumentSettings = {
    units: DocumentUnits
}
