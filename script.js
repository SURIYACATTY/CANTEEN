var bookingType = localStorage.getItem("bookingType") || "";
var tableNumber = localStorage.getItem("tableNumber") || "";
var tableCharge = Number(localStorage.getItem("tableCharge")) || 0;
var foodItems = JSON.parse(localStorage.getItem("foodItems") || "[]");

var API_BASE_URL = "http://localhost:5000/api";

function saveData() {
    localStorage.setItem("bookingType", bookingType);
    localStorage.setItem("tableNumber", tableNumber);
    localStorage.setItem("tableCharge", tableCharge);
    localStorage.setItem("foodItems", JSON.stringify(foodItems));
}

function selectBookingType(type, price) {
    bookingType = type;
    tableNumber = "";
    tableCharge = 0;

    localStorage.setItem("bookingType", type);
    localStorage.removeItem("tableNumber");
    localStorage.setItem("tableCharge", "0");

    var normalCard = document.getElementById("normalCard");
    var premiumCard = document.getElementById("premiumCard");

    if (normalCard) {
        normalCard.classList.remove("active");
    }

    if (premiumCard) {
        premiumCard.classList.remove("active");
    }

    if (type === "Normal" && normalCard) {
        normalCard.classList.add("active");
    }

    if (type === "Premium" && premiumCard) {
        premiumCard.classList.add("active");
    }

    showTables(type);
}

async function showTables(type) {
    var normalTables = document.querySelectorAll(".normal-table");
    var premiumTables = document.querySelectorAll(".premium-table");

    normalTables.forEach(function(table) {
        table.style.display = "none";
    });

    premiumTables.forEach(function(table) {
        table.style.display = "none";
    });

    if (type === "Normal") {
        normalTables.forEach(function(table) {
            table.style.display = "flex";
        });
    }

    if (type === "Premium") {
        premiumTables.forEach(function(table) {
            table.style.display = "flex";
        });
    }

    await checkTableAvailability();
}

async function getBookedTables(date, time) {
    if (!date || !time) {
        return [];
    }

    try {
        var response = await fetch(
            API_BASE_URL +
            "/bookings/availability?date=" +
            encodeURIComponent(date) +
            "&time=" +
            encodeURIComponent(time)
        );

        if (!response.ok) {
            throw new Error("Unable to check table availability");
        }

        var data = await response.json();

        if (!data.success) {
            throw new Error(
                data.message ||
                "Unable to check table availability"
            );
        }

        return data.bookedTables || [];

    } catch (error) {
        console.error("Availability check failed:", error);

        alert(
            "Unable to check table availability. Please make sure the backend server is running."
        );

        return null;
    }
}

async function isTableBooked(table, date, time) {
    var bookedTables = await getBookedTables(date, time);

    if (bookedTables === null) {
        return true;
    }

    return bookedTables.includes(table);
}

async function selectTable(number, charge, element) {
    var dateElement = document.getElementById("bookingDate");
    var timeElement = document.getElementById("bookingTime");

    if (!dateElement || !dateElement.value) {
        alert("Please select a date before selecting a table.");
        return;
    }

    if (!timeElement || !timeElement.value) {
        alert("Please select a time before selecting a table.");
        return;
    }

    var booked = await isTableBooked(
        number,
        dateElement.value,
        timeElement.value
    );

    if (booked) {
        alert(
            "This table is already booked for the selected date and time."
        );
        return;
    }

    tableNumber = number;
    tableCharge = Number(charge) || 0;

    document.querySelectorAll(".table-card").forEach(function(card) {
        card.classList.remove("selected");
        card.classList.remove("active");
    });

    if (element) {
        element.classList.add("selected");
    }

    localStorage.setItem("tableNumber", tableNumber);
    localStorage.setItem("tableCharge", tableCharge);
}

async function checkTableAvailability() {
    var dateElement = document.getElementById("bookingDate");
    var timeElement = document.getElementById("bookingTime");

    if (!dateElement || !dateElement.value) {
        document.querySelectorAll(".table-card").forEach(function(card) {
            card.classList.remove("booked");
            card.style.opacity = "1";
            card.style.pointerEvents = "auto";
            card.style.cursor = "pointer";
        });

        return;
    }

    var date = dateElement.value;
    var time = timeElement ? timeElement.value : "";

    if (!time) {
        document.querySelectorAll(".table-card").forEach(function(card) {
            card.classList.remove("booked");
            card.style.opacity = "1";
            card.style.pointerEvents = "auto";
            card.style.cursor = "pointer";
        });

        return;
    }

    var bookedTables = await getBookedTables(date, time);

    if (bookedTables === null) {
        return;
    }

    document.querySelectorAll(".table-card").forEach(function(card) {
        var strong = card.querySelector("strong");

        if (!strong) {
            return;
        }

        var table = strong.textContent.trim();

        if (bookedTables.includes(table)) {
            card.classList.add("booked");
            card.classList.remove("selected");
            card.style.opacity = "0.45";
            card.style.pointerEvents = "none";
            card.style.cursor = "not-allowed";
        } else {
            card.classList.remove("booked");
            card.style.opacity = "1";
            card.style.pointerEvents = "auto";
            card.style.cursor = "pointer";
        }
    });

    if (tableNumber && bookedTables.includes(tableNumber)) {
        tableNumber = "";
        tableCharge = 0;

        localStorage.removeItem("tableNumber");
        localStorage.setItem("tableCharge", "0");

        document.querySelectorAll(".table-card").forEach(function(card) {
            card.classList.remove("selected");
        });
    }
}

async function saveDate() {
    var date = document.getElementById("bookingDate");

    if (date && date.value) {
        localStorage.setItem("bookingDate", date.value);
        await checkTableAvailability();
    }
}

async function saveTime() {
    var time = document.getElementById("bookingTime");

    if (time && time.value) {
        localStorage.setItem("bookingTime", time.value);
        await checkTableAvailability();
    }
}

function saveGuests() {
    var guests = document.getElementById("guests");

    if (guests && guests.value) {
        localStorage.setItem("guests", guests.value);
    }
}

async function confirmBooking() {
    var date = document.getElementById("bookingDate");
    var time = document.getElementById("bookingTime");
    var guests = document.getElementById("guests");

    if (!bookingType) {
        alert("Please select Normal or Premium booking.");
        return;
    }

    if (!date || !date.value) {
        alert("Please select a date.");
        return;
    }

    if (!time || !time.value) {
        alert("Please select a time.");
        return;
    }

    if (!tableNumber) {
        alert("Please select a table.");
        return;
    }

    if (!guests || !guests.value) {
        alert("Please select the number of guests.");
        return;
    }

    var booked = await isTableBooked(
        tableNumber,
        date.value,
        time.value
    );

    if (booked) {
        alert(
            "This table is already booked for the selected date and time. Please choose another table."
        );

        tableNumber = "";
        tableCharge = 0;

        localStorage.removeItem("tableNumber");
        localStorage.setItem("tableCharge", "0");

        await checkTableAvailability();
        return;
    }

    localStorage.setItem("bookingType", bookingType);
    localStorage.setItem("tableNumber", tableNumber);
    localStorage.setItem("tableCharge", tableCharge);
    localStorage.setItem("bookingDate", date.value);
    localStorage.setItem("bookingTime", time.value);
    localStorage.setItem("guests", guests.value);
    localStorage.setItem("foodItems", JSON.stringify(foodItems));

    window.location.href = "menu.html";
}

function addFood(name, price, button) {
    price = Number(price);

    var existing = foodItems.find(function(item) {
        return item.name === name;
    });

    if (existing) {
        existing.quantity += 1;
    } else {
        foodItems.push({
            name: name,
            price: price,
            quantity: 1
        });
    }

    saveData();

    var selectedItem = foodItems.find(function(item) {
        return item.name === name;
    });

    if (button && selectedItem) {
        button.textContent =
            "Add (" + selectedItem.quantity + ")";
    }

    updateCart();
    updateSummary();
}

function updateCart() {
    var cartCount = document.getElementById("cartCount");
    var cartTotal = document.getElementById("cartTotal");
    var miniCart = document.getElementById("miniCart");

    var count = 0;
    var total = 0;

    foodItems.forEach(function(item) {
        count += Number(item.quantity) || 0;

        total +=
            (Number(item.price) || 0) *
            (Number(item.quantity) || 0);
    });

    if (cartCount) {
        cartCount.textContent = count;
    }

    if (cartTotal) {
        cartTotal.textContent = "₹" + total;
    }

    if (miniCart) {
        miniCart.style.display =
            count > 0 ? "flex" : "none";
    }
}

function getFoodTotal() {
    var total = 0;

    foodItems.forEach(function(item) {
        total +=
            (Number(item.price) || 0) *
            (Number(item.quantity) || 0);
    });

    return total;
}

function increaseFood(index) {
    if (!foodItems[index]) {
        return;
    }

    foodItems[index].quantity += 1;

    saveData();
    updateCart();
    updateSummary();
}

function decreaseFood(index) {
    if (!foodItems[index]) {
        return;
    }

    foodItems[index].quantity -= 1;

    if (foodItems[index].quantity <= 0) {
        foodItems.splice(index, 1);
    }

    saveData();
    updateCart();
    updateSummary();
}

function removeFood(index) {
    if (!foodItems[index]) {
        return;
    }

    foodItems.splice(index, 1);

    saveData();
    updateCart();
    updateSummary();
}

function openCart() {
    window.location.href = "summary.html";
}

function goToSummary() {
    window.location.href = "summary.html";
}

function updateFoodSummary() {
    var container =
        document.getElementById("selectedFood");

    if (!container) {
        container =
            document.getElementById("foodSummary");
    }

    if (!container) {
        return;
    }

    if (foodItems.length === 0) {
        container.innerHTML =
            "<p>No food items selected.</p>";
        return;
    }

    var html = "";

    foodItems.forEach(function(item, index) {
        var itemTotal =
            (Number(item.price) || 0) *
            (Number(item.quantity) || 0);

        html += "<div class='food-item'>";
        html += "<div>";
        html += "<strong>" + item.name + "</strong>";
        html +=
            "<small>₹" +
            item.price +
            " × " +
            item.quantity +
            "</small>";
        html += "</div>";

        html += "<div>";

        html +=
            "<button type='button' onclick='decreaseFood(" +
            index +
            ")'>−</button>";

        html +=
            "<span>" +
            item.quantity +
            "</span>";

        html +=
            "<button type='button' onclick='increaseFood(" +
            index +
            ")'>+</button>";

        html +=
            "<strong> ₹" +
            itemTotal +
            "</strong>";

        html += "</div>";
        html += "</div>";
    });

    container.innerHTML = html;
}

function updateSummary() {
    var savedBookingType =
        localStorage.getItem("bookingType") || "";

    var savedTable =
        localStorage.getItem("tableNumber") || "";

    var savedTableCharge =
        Number(
            localStorage.getItem("tableCharge")
        ) || 0;

    var savedDate =
        localStorage.getItem("bookingDate") || "";

    var savedTime =
        localStorage.getItem("bookingTime") || "";

    var savedGuests =
        localStorage.getItem("guests") || "";

    try {
        foodItems =
            JSON.parse(
                localStorage.getItem("foodItems") ||
                "[]"
            );

        if (!Array.isArray(foodItems)) {
            foodItems = [];
        }
    } catch (error) {
        foodItems = [];
    }

    var foodTotal = getFoodTotal();

    var grandTotal =
        savedTableCharge + foodTotal;

    var bookingTypeElement =
        document.getElementById(
            "summaryBookingType"
        );

    var tableElement =
        document.getElementById(
            "summaryTable"
        );

    var tableChargeElement =
        document.getElementById(
            "summaryTableCharge"
        );

    var dateElement =
        document.getElementById(
            "summaryDate"
        );

    var timeElement =
        document.getElementById(
            "summaryTime"
        );

    var guestsElement =
        document.getElementById(
            "summaryGuests"
        );

    var foodTotalElement =
        document.getElementById(
            "summaryFoodTotal"
        );

    var grandTotalElement =
        document.getElementById(
            "summaryGrandTotal"
        );

    if (bookingTypeElement) {
        bookingTypeElement.textContent =
            savedBookingType ||
            "Not selected";
    }

    if (tableElement) {
        tableElement.textContent =
            savedTable ||
            "Not selected";
    }

    if (tableChargeElement) {
        tableChargeElement.textContent =
            "₹" + savedTableCharge;
    }

    if (dateElement) {
        dateElement.textContent =
            savedDate ||
            "Not selected";
    }

    if (timeElement) {
        timeElement.textContent =
            savedTime ||
            "Not selected";
    }

    if (guestsElement) {
        guestsElement.textContent =
            savedGuests
                ? savedGuests + " Guest(s)"
                : "Not selected";
    }

    if (foodTotalElement) {
        foodTotalElement.textContent =
            "₹" + foodTotal;
    }

    if (grandTotalElement) {
        grandTotalElement.textContent =
            "₹" + grandTotal;
    }

    updateFoodSummary();
    updateCart();
}

function searchFood() {
    var input =
        document.getElementById(
            "foodSearch"
        );

    if (!input) {
        return;
    }

    var search =
        input.value
            .toLowerCase()
            .trim();

    var cards =
        document.querySelectorAll(
            ".food-card"
        );

    cards.forEach(function(card) {
        var text =
            card.textContent
                .toLowerCase();

        card.style.display =
            text.includes(search)
                ? ""
                : "none";
    });
}

function filterMenu(category) {
    var cards =
        document.querySelectorAll(
            ".food-card"
        );

    cards.forEach(function(card) {
        var cardCategory =
            card.getAttribute(
                "data-category"
            );

        if (
            category === "all" ||
            cardCategory === category
        ) {
            card.style.display = "";
        } else {
            card.style.display = "none";
        }
    });
}

function selectCategory(category) {
    filterMenu(category);
}

function getGrandTotal() {
    var savedTableCharge =
        Number(
            localStorage.getItem("tableCharge")
        ) || 0;

    var savedFoodItems = [];

    try {
        savedFoodItems =
            JSON.parse(
                localStorage.getItem("foodItems") ||
                "[]"
            );

        if (!Array.isArray(savedFoodItems)) {
            savedFoodItems = [];
        }
    } catch (error) {
        savedFoodItems = [];
    }

    var foodTotal = 0;

    savedFoodItems.forEach(function(item) {
        foodTotal +=
            (Number(item.price) || 0) *
            (Number(item.quantity) || 0);
    });

    return savedTableCharge + foodTotal;
}

async function makePayment() {
    var total = getGrandTotal();

    if (total <= 0) {
        alert(
            "Please select a table or food item before payment."
        );
        return;
    }

    var bookingType =
        localStorage.getItem("bookingType") ||
        "";

    var tableNumber =
        localStorage.getItem("tableNumber") ||
        "";

    var date =
        localStorage.getItem("bookingDate") ||
        "";

    var time =
        localStorage.getItem("bookingTime") ||
        "";

    var guests =
        localStorage.getItem("guests") ||
        "";

    var tableCharge =
        Number(
            localStorage.getItem("tableCharge")
        ) || 0;

    var savedFoodItems = [];

    try {
        savedFoodItems =
            JSON.parse(
                localStorage.getItem("foodItems") ||
                "[]"
            );

        if (!Array.isArray(savedFoodItems)) {
            savedFoodItems = [];
        }
    } catch (error) {
        savedFoodItems = [];
    }

    if (
        !bookingType ||
        !tableNumber ||
        !date ||
        !time ||
        !guests
    ) {
        alert(
            "Please complete your booking details before payment."
        );
        return;
    }

    try {
        var availability =
            await getBookedTables(
                date,
                time
            );

        if (availability === null) {
            return;
        }

        if (
            availability.includes(
                tableNumber
            )
        ) {
            alert(
                "This table is already booked for the selected date and time."
            );
            return;
        }

        var foodTotal = 0;

        savedFoodItems.forEach(function(item) {
            foodTotal +=
                (Number(item.price) || 0) *
                (Number(item.quantity) || 0);
        });

        var response =
            await fetch(
                "http://localhost:5000/api/payment/create-order",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        amount: total,
                        bookingType: bookingType,
                        tableNumber: tableNumber,
                        date: date,
                        time: time,
                        guests: Number(guests),
                        foodItems: savedFoodItems,
                        tableCharge: tableCharge,
                        foodTotal: foodTotal
                    })
                }
            );

        var text =
            await response.text();

        if (!response.ok) {
            throw new Error(
                text ||
                "Payment order creation failed"
            );
        }

        var data;

        try {
            data =
                JSON.parse(text);
        } catch (error) {
            throw new Error(
                "Backend returned invalid JSON. Check that server.js is running on port 5000."
            );
        }

        if (!data.success) {
            throw new Error(
                data.message ||
                "Unable to create payment order."
            );
        }

        var options = {
            key:
                data.keyId ||
                data.key,

            amount:
                data.order.amount,

            currency:
                data.order.currency ||
                "INR",

            name:
                "Smart Restaurant",

            description:
                "Table Booking and Food Order",

            order_id:
                data.order.id,

            handler:
                async function(payment) {
                    try {
                        var verifyResponse =
                            await fetch(
                                "http://localhost:5000/api/payment/verify",
                                {
                                    method: "POST",

                                    headers: {
                                        "Content-Type":
                                            "application/json"
                                    },

                                    body:
                                        JSON.stringify({
                                            razorpay_order_id:
                                                payment.razorpay_order_id,

                                            razorpay_payment_id:
                                                payment.razorpay_payment_id,

                                            razorpay_signature:
                                                payment.razorpay_signature
                                        })
                                }
                            );

                        var verifyText =
                            await verifyResponse.text();

                        var verifyData;

                        try {
                            verifyData =
                                JSON.parse(
                                    verifyText
                                );
                        } catch (error) {
                            throw new Error(
                                "Payment verification returned an invalid response."
                            );
                        }

                        if (
                            !verifyResponse.ok ||
                            !verifyData.success
                        ) {
                            throw new Error(
                                verifyData.message ||
                                "Payment verification failed."
                            );
                        }

                        localStorage.setItem(
                            "paymentStatus",
                            "Paid"
                        );

                        localStorage.setItem(
                            "paymentId",
                            payment.razorpay_payment_id
                        );

                        localStorage.removeItem(
                            "bookedTables"
                        );

                        window.location.href =
                            "payment-success.html";

                    } catch (error) {
                        alert(
                            "Payment verification failed: " +
                            error.message
                        );
                    }
                },

            modal: {
                ondismiss:
                    function() {
                        localStorage.removeItem(
                            "paymentStatus"
                        );

                        localStorage.removeItem(
                            "paymentId"
                        );
                    }
            },

            theme: {
                color: "#b7893c"
            }
        };

        var razorpay =
            new Razorpay(options);

        razorpay.on(
            "payment.failed",
            function(response) {
                localStorage.removeItem(
                    "paymentStatus"
                );

                localStorage.removeItem(
                    "paymentId"
                );

                alert(
                    "Payment failed: " +
                    (
                        response.error.description ||
                        "Please try again."
                    )
                );
            }
        );

        razorpay.open();

    } catch (error) {
        alert(
            "Payment error: " +
            error.message
        );
    }
}

function markBookingAsPaid() {
    return;
}

function showLogin() {
    window.location.href =
        "admin-login.html";
}

function openPayment() {
    makePayment();
}

function clearBooking() {
    localStorage.removeItem("bookingType");
    localStorage.removeItem("tableNumber");
    localStorage.removeItem("tableCharge");
    localStorage.removeItem("bookingDate");
    localStorage.removeItem("bookingTime");
    localStorage.removeItem("guests");
    localStorage.removeItem("foodItems");
    localStorage.removeItem("paymentAmount");
    localStorage.removeItem("paymentStatus");
    localStorage.removeItem("paymentId");

    bookingType = "";
    tableNumber = "";
    tableCharge = 0;
    foodItems = [];

    window.location.href =
        "reservation.html";
}

function resetReservationFields() {
    var date =
        document.getElementById(
            "bookingDate"
        );

    var time =
        document.getElementById(
            "bookingTime"
        );

    var guests =
        document.getElementById(
            "guests"
        );

    if (date) {
        date.value = "";
    }

    if (time) {
        time.value = "";
    }

    if (guests) {
        guests.selectedIndex = 0;
        guests.value = "";
    }

    localStorage.removeItem(
        "bookingDate"
    );

    localStorage.removeItem(
        "bookingTime"
    );

    localStorage.removeItem(
        "guests"
    );
}

async function loadSavedBooking() {
    bookingType =
        localStorage.getItem(
            "bookingType"
        ) || "";

    tableNumber =
        localStorage.getItem(
            "tableNumber"
        ) || "";

    tableCharge =
        Number(
            localStorage.getItem(
                "tableCharge"
            )
        ) || 0;

    try {
        foodItems =
            JSON.parse(
                localStorage.getItem(
                    "foodItems"
                ) || "[]"
            );

        if (!Array.isArray(foodItems)) {
            foodItems = [];
        }
    } catch (error) {
        foodItems = [];
    }

    if (bookingType) {
        await showTables(
            bookingType
        );

        var normalCard =
            document.getElementById(
                "normalCard"
            );

        var premiumCard =
            document.getElementById(
                "premiumCard"
            );

        if (normalCard) {
            normalCard.classList.remove(
                "active"
            );
        }

        if (premiumCard) {
            premiumCard.classList.remove(
                "active"
            );
        }

        if (
            bookingType === "Normal" &&
            normalCard
        ) {
            normalCard.classList.add(
                "active"
            );
        }

        if (
            bookingType === "Premium" &&
            premiumCard
        ) {
            premiumCard.classList.add(
                "active"
            );
        }

    } else {
        document
            .querySelectorAll(
                ".normal-table"
            )
            .forEach(function(table) {
                table.style.display =
                    "none";
            });

        document
            .querySelectorAll(
                ".premium-table"
            )
            .forEach(function(table) {
                table.style.display =
                    "none";
            });
    }

    document
        .querySelectorAll(
            ".table-card"
        )
        .forEach(function(card) {
            card.classList.remove(
                "selected"
            );
        });

    if (tableNumber) {
        document
            .querySelectorAll(
                ".table-card"
            )
            .forEach(function(card) {
                var strong =
                    card.querySelector(
                        "strong"
                    );

                if (
                    strong &&
                    strong.textContent.trim() ===
                    tableNumber
                ) {
                    card.classList.add(
                        "selected"
                    );
                }
            });
    }

    await checkTableAvailability();

    updateCart();
    updateSummary();
}

document.addEventListener(
    "DOMContentLoaded",
    async function() {

        var isMenuPage =
            document.getElementById(
                "miniCart"
            ) ||
            document.getElementById(
                "foodSearch"
            );

        if (isMenuPage) {
            foodItems = [];

            localStorage.setItem(
                "foodItems",
                JSON.stringify([])
            );
        }

        await loadSavedBooking();

        var isReservationPage =
            document.getElementById(
                "bookingDate"
            ) ||
            document.getElementById(
                "bookingTime"
            ) ||
            document.getElementById(
                "guests"
            );

        if (isReservationPage) {
            resetReservationFields();
        }

        var date =
            document.getElementById(
                "bookingDate"
            );

        var time =
            document.getElementById(
                "bookingTime"
            );

        var guests =
            document.getElementById(
                "guests"
            );

        if (date) {
            date.addEventListener(
                "change",
                saveDate
            );
        }

        if (time) {
            time.addEventListener(
                "change",
                saveTime
            );
        }

        if (guests) {
            guests.addEventListener(
                "change",
                saveGuests
            );
        }

        updateCart();
    }
);