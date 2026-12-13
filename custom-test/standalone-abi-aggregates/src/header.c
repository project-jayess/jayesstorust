#include "jayess.h"

void verify_layout(struct JayessArgument_10_round_trip_0 input) {
    struct JayessStatus_round_trip result = round_trip(input, 19);
    if (result.ok && result.value.item_0.present) {
        double score = result.value.item_0.value.item_0;
        (void)score;
    }
    jayess_free_status_round_trip(result);
}
