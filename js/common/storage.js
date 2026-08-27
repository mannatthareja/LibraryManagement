/* ============================================================
   LIBBRIGADE STORAGE
============================================================ */


/*
  Save data
*/

function setStorage(
  key,
  value
) {

  localStorage.setItem(
    key,
    JSON.stringify(value)
  );

}


/*
  Get data
*/

function getStorage(
  key,
  defaultValue = null
) {

  const value =
    localStorage.getItem(key);


  if (!value) {

    return defaultValue;

  }


  try {

    return JSON.parse(value);

  } catch {

    return value;

  }

}


/*
  Remove data
*/

function removeStorage(
  key
) {

  localStorage.removeItem(
    key
  );

}


/*
  Clear project session
*/

function clearSession() {

  const keys = [

    "currentUser",

    "loggedInUser",

    "libbrigadeCurrentUser",

    "user"

  ];


  keys.forEach(
    function (key) {

      localStorage.removeItem(
        key
      );

    }
  );

}