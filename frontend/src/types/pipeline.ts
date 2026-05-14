export interface EmployeeRecord {
  employeeId: string
  name: string
  orgLevel1: string
  orgLevel2: string
  position: string
  supervisor: string
}

export interface LaborRecord {
  employeeId: string
  name: string
  orgLevel1: string
  salaryEarnings: number
  bonus: number
  employerTaxes: number
  commission: number
  hourlyEarnings: number
  overtime: number
  pto: number
  expenses: number
  nec1099: number
  sick: number
  holiday: number
}

export interface EarningsRecord {
  employeeId: string
  name: string
  payItemName: string
  earningsHours: number
  earningsAmount: number
  checkDate: string
  checkNumber: string
}

export interface TurnoverRecord {
  employeeId: string
  name: string
  status: string
  statusReason: string
  changeDate: string
  position: string
  orgLevel1: string
  supervisor: string
}
