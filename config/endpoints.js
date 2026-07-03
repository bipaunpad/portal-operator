export const API_CONFIG = {
  BASE_URL: "https://script.google.com/macros/s/AKfycbxvI9YSNzMAW90w9QJBY8W2XVnYketmFJkNfGhAHo6g4juceWY50EjM7y2yG_YojZHX/exec",
  APP_NAME: "Portal Operator BIPA Unpad",
  STORAGE_KEY: "bipa_operator_token",
  OPERATOR_NAME_KEY: "bipa_operator_name"
};

export const ACTIONS = {
  PING: "ping",
  LOGIN_OPERATOR: "loginOperator",
  VALIDATE_OPERATOR_SESSION: "validateOperatorSession",
  LOGOUT_OPERATOR: "logoutOperator",
  OPERATOR_DATA: "operatorData",
  LIST_ROWS: "listRows",
  UPSERT_ROW: "upsertRow",
  DELETE_ROW: "deleteRow",
  REVIEW_PLACEMENT: "reviewPlacement",
  PLACE_STUDENT: "placeStudent",
  SCHEMA: "schema"
};

export function isApiConfigured() {
  return API_CONFIG.BASE_URL && API_CONFIG.BASE_URL.startsWith("https://script.google.com/macros/");
}
